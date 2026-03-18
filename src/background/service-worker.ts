import { appendToolTrace, updateTabSession } from "@/lib/storage";
import type {
  BuddyToolName,
  PageSnapshot,
  RuntimeEnvelope,
  RuntimeResponse,
  ToolTrace,
} from "@/lib/types";

const windowKey = (tabId: number) => `buddy:window:${tabId}`;
const reverseWindowKey = (windowId: number) => `buddy:window-id:${windowId}`;

async function getActiveTab() {
  const normalWindows = await chrome.windows.getAll({
    populate: true,
    windowTypes: ["normal"],
  });

  const focusedWindow = normalWindows.find((windowInfo) => windowInfo.focused);
  const candidateTabs = (focusedWindow ? [focusedWindow, ...normalWindows] : normalWindows).flatMap(
    (windowInfo) => windowInfo.tabs ?? [],
  );
  const tab = candidateTabs.find(
    (candidate) =>
      candidate.id &&
      candidate.active &&
      candidate.url &&
      !candidate.url.startsWith("chrome-extension://"),
  );

  if (!tab?.id) {
    throw new Error("No active tab is available.");
  }

  return tab;
}

async function openBuddyWindow(tabId: number) {
  const existing = await chrome.storage.session.get(windowKey(tabId));
  const existingWindowId = existing[windowKey(tabId)] as number | undefined;

  if (existingWindowId) {
    try {
      await chrome.windows.update(existingWindowId, { focused: true });
      return existingWindowId;
    } catch {
      await chrome.storage.session.remove(windowKey(tabId));
    }
  }

  const url = chrome.runtime.getURL(`src/entrypoints/dev/index.html?tabId=${tabId}`);
  const created = await chrome.windows.create({
    url,
    type: "popup",
    focused: true,
    width: 500,
    height: 860,
  });

  if (!created || !created.id) {
    throw new Error("Buddy window could not be created.");
  }

  await chrome.storage.session.set({
    [windowKey(tabId)]: created.id,
    [reverseWindowKey(created.id)]: tabId,
  });

  return created.id;
}

function createTrace(tabId: number, toolName: string, input: unknown, result: unknown): ToolTrace {
  return {
    id: crypto.randomUUID(),
    tabId,
    toolName: toolName as ToolTrace["toolName"],
    input,
    result,
    createdAt: new Date().toISOString(),
  };
}

function createPermissionError(message: string) {
  return {
    ok: false,
    kind: "permission_error" as const,
    message,
  };
}

async function syncLatestSnapshot(tabId: number, toolName: string, payload: unknown) {
  if (!payload || typeof payload !== "object" || !("ok" in payload)) {
    return;
  }

  if (toolName === "get_page_context" && payload.ok && "output" in payload) {
    const snapshot = payload.output as PageSnapshot | undefined;
    if (!snapshot) {
      return;
    }

    await updateTabSession(tabId, {
      latestSnapshot: {
        snapshotId: snapshot.snapshotId,
        url: snapshot.url,
        title: snapshot.title,
        capturedAt: snapshot.capturedAt,
      },
    });
    return;
  }

  if (
    (toolName === "click_element" || toolName === "fill_form_field") &&
    payload.ok
  ) {
    await updateTabSession(tabId, { latestSnapshot: null });
  }
}

async function ensureContentScript(tabId: number): Promise<boolean> {
  try {
    // Ping the content script to see if it's already loaded
    await chrome.tabs.sendMessage(tabId, { type: "buddy:ping" });
    return true;
  } catch {
    // Not loaded — try to inject it
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["src/bridge/page-bridge.ts"],
      });
      // Give it a moment to initialise
      await new Promise((r) => setTimeout(r, 100));
      return true;
    } catch {
      return false;
    }
  }
}

async function sendPageCommand(
  tabId: number,
  toolName: BuddyToolName,
  input: unknown,
) {
  const reachable = await ensureContentScript(tabId);
  if (!reachable) {
    return createPermissionError(
      "Buddy could not reach that page. Make sure you have a normal http(s) tab open and try again.",
    );
  }

  try {
    const result = await chrome.tabs.sendMessage(tabId, {
      type: "buddy:page-command",
      tabId,
      toolName,
      input,
    });
    if (result === undefined || result === null) {
      return createPermissionError(
        "Page bridge did not respond. The page may have navigated or been closed. Try rebinding to the active tab.",
      );
    }
    return result;
  } catch (error) {
    const detail = error instanceof Error ? error.message : "Chrome could not reach the page.";
    return createPermissionError(
      `Buddy could not reach that page. Open a normal http(s) tab and try again. Details: ${detail}`,
    );
  }
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) {
    return;
  }

  await openBuddyWindow(tab.id);
});

chrome.runtime.onMessage.addListener((message: RuntimeEnvelope, _sender, sendResponse) => {
  void (async () => {
    try {
      if (message.type === "buddy:get-active-tab") {
        const tab = await getActiveTab();
        const response: RuntimeResponse = {
          ok: true,
          tabId: tab.id,
          payload: {
            id: tab.id,
            title: tab.title ?? "",
            url: tab.url ?? "",
          },
        };
        sendResponse(response);
        return;
      }

      if (message.type === "buddy:get-tab-info") {
        const tab = await chrome.tabs.get(message.tabId);
        sendResponse({
          ok: true,
          tabId: tab.id,
          payload: {
            id: tab.id,
            title: tab.title ?? "",
            url: tab.url ?? "",
          },
        });
        return;
      }

      if (message.type === "buddy:open-window") {
        await openBuddyWindow(message.tabId);
        sendResponse({ ok: true });
        return;
      }

      if (message.type === "buddy:page-command") {
        const payload = await sendPageCommand(message.tabId, message.toolName, message.input);

        await syncLatestSnapshot(message.tabId, message.toolName, payload);
        await appendToolTrace(
          message.tabId,
          createTrace(message.tabId, message.toolName, message.input, payload),
        );

        sendResponse({ ok: true, payload });
        return;
      }

      sendResponse({ ok: false, error: "Unknown runtime message." });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Unknown Buddy error.",
      });
    }
  })();

  return true;
});

chrome.windows.onRemoved.addListener((windowId) => {
  void (async () => {
    const stored = await chrome.storage.session.get(reverseWindowKey(windowId));
    const tabId = stored[reverseWindowKey(windowId)] as number | undefined;

    if (!tabId) {
      return;
    }

    await chrome.storage.session.remove([
      reverseWindowKey(windowId),
      windowKey(tabId),
    ]);
  })();
});
