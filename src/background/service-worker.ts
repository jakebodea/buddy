import bridgeScript from "@/bridge/page-bridge.tsx?script";
import { appendToolTrace } from "@/lib/storage";
import type { RuntimeEnvelope, RuntimeResponse, ToolTrace } from "@/lib/types";

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({
    active: true,
    lastFocusedWindow: true,
  });

  if (!tab?.id) {
    throw new Error("No active tab is available.");
  }

  return tab;
}

async function ensureBridge(tabId: number) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "buddy:ping" });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: [bridgeScript],
    });

    for (let attempt = 0; attempt < 10; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      try {
        await chrome.tabs.sendMessage(tabId, { type: "buddy:ping" });
        return;
      } catch {
        // Wait for the bridge listener to attach.
      }
    }

    throw new Error("Buddy page bridge did not become ready after injection.");
  }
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

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id) {
    return;
  }

  await ensureBridge(tab.id);
  await chrome.tabs.sendMessage(tab.id, {
    type: "buddy:toggle-ui",
    tabId: tab.id,
  });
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

      if (message.type === "buddy:toggle-overlay") {
        await ensureBridge(message.tabId);
        await chrome.tabs.sendMessage(message.tabId, {
          type: "buddy:toggle-ui",
          tabId: message.tabId,
        });
        sendResponse({ ok: true });
        return;
      }

      if (message.type === "buddy:page-command") {
        await ensureBridge(message.tabId);
        const payload = await chrome.tabs.sendMessage(message.tabId, {
          type: "buddy:page-command",
          toolName: message.toolName,
          input: message.input,
        });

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
