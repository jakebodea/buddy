import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { BuddyOverlayApp } from "@/overlay/BuddyOverlayApp";
import { BUDDY_HIGHLIGHT_ID, BUDDY_ROOT_ID } from "@/lib/constants";
import type {
  ClickElementInput,
  ClickElementResult,
  FillFormFieldInput,
  FillFormFieldResult,
  GetPageContextResult,
  HighlightElementInput,
  HighlightElementResult,
  PageElement,
  PageSnapshot,
} from "@/lib/types";
import overlayStyles from "@/styles/globals.css?inline";
import { createPageSnapshot } from "./serializer";

type BridgeState = {
  snapshots: Map<string, PageSnapshot>;
  overlayRoot: Root | null;
  tabId: number | null;
};

declare global {
  interface Window {
    __buddyBridgeState__?: BridgeState;
    __buddyBridgeReady?: boolean;
  }
}

const state =
  window.__buddyBridgeState__ ??
  (window.__buddyBridgeState__ = {
    snapshots: new Map(),
    overlayRoot: null,
    tabId: null,
  });

function getOrCreateRoot() {
  let root = document.getElementById(BUDDY_ROOT_ID);
  if (!root) {
    root = document.createElement("div");
    root.id = BUDDY_ROOT_ID;
    root.style.position = "fixed";
    root.style.inset = "0";
    root.style.zIndex = "2147483646";
    root.style.pointerEvents = "none";
    document.documentElement.append(root);
  }

  return root;
}

function removeOverlay() {
  state.overlayRoot?.unmount();
  state.overlayRoot = null;
  document.getElementById(BUDDY_ROOT_ID)?.remove();
}

function mountOverlay(tabId: number) {
  const root = getOrCreateRoot();
  const shadowRoot = root.shadowRoot ?? root.attachShadow({ mode: "open" });
  shadowRoot.replaceChildren();

  const style = document.createElement("style");
  style.textContent = overlayStyles;

  const mountPoint = document.createElement("div");
  shadowRoot.append(style, mountPoint);

  state.tabId = tabId;
  state.overlayRoot = createRoot(mountPoint);
  state.overlayRoot.render(
    createElement(BuddyOverlayApp, {
      tabId,
      onClose: removeOverlay,
    }),
  );
}

function clearHighlightLayer() {
  document.getElementById(BUDDY_HIGHLIGHT_ID)?.remove();
}

function findSnapshotElement(
  snapshotId: string,
  elementId: string,
): { snapshot: PageSnapshot; element: PageElement; node: HTMLElement } | null {
  const snapshot = state.snapshots.get(snapshotId);
  if (!snapshot) {
    return null;
  }

  const element = snapshot.elements.find(
    (entry: PageElement) => entry.id === elementId,
  );
  if (!element) {
    return null;
  }

  const node = Array.from(document.querySelectorAll<HTMLElement>("body *")).find(
    (candidate: HTMLElement) =>
      candidate.tagName.toLowerCase() === element.tagName &&
      Math.round(candidate.getBoundingClientRect().top) === element.rect.top &&
      Math.round(candidate.getBoundingClientRect().left) === element.rect.left &&
      Math.round(candidate.getBoundingClientRect().width) === element.rect.width,
  );

  return node ? { snapshot, element, node } : null;
}

function createHighlightLayer(target: HTMLElement, message: string) {
  clearHighlightLayer();

  const rect = target.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.id = BUDDY_HIGHLIGHT_ID;
  layer.style.position = "fixed";
  layer.style.inset = "0";
  layer.style.pointerEvents = "none";
  layer.style.zIndex = "2147483645";

  const spotlight = document.createElement("div");
  spotlight.style.position = "fixed";
  spotlight.style.top = `${Math.max(8, rect.top - 8)}px`;
  spotlight.style.left = `${Math.max(8, rect.left - 8)}px`;
  spotlight.style.width = `${Math.max(24, rect.width + 16)}px`;
  spotlight.style.height = `${Math.max(24, rect.height + 16)}px`;
  spotlight.style.borderRadius = "16px";
  spotlight.style.boxShadow = "0 0 0 9999px rgba(10, 18, 28, 0.72)";
  spotlight.style.border = "2px solid rgba(81, 180, 255, 0.95)";

  const tooltip = document.createElement("div");
  tooltip.textContent = message;
  tooltip.style.position = "fixed";
  tooltip.style.top = `${Math.max(12, rect.top - 52)}px`;
  tooltip.style.left = `${Math.max(12, rect.left)}px`;
  tooltip.style.maxWidth = "280px";
  tooltip.style.padding = "10px 14px";
  tooltip.style.borderRadius = "14px";
  tooltip.style.background = "rgba(255, 248, 238, 0.97)";
  tooltip.style.color = "#1f2d3d";
  tooltip.style.font = "600 13px/1.35 'IBM Plex Sans', ui-sans-serif, system-ui";
  tooltip.style.boxShadow = "0 12px 28px rgba(0, 0, 0, 0.25)";
  tooltip.style.border = "1px solid rgba(255, 173, 96, 0.4)";

  layer.append(spotlight, tooltip);
  document.documentElement.append(layer);
}

function pulseClick(target: HTMLElement) {
  const rect = target.getBoundingClientRect();
  const ring = document.createElement("div");
  ring.style.position = "fixed";
  ring.style.top = `${rect.top + rect.height / 2 - 18}px`;
  ring.style.left = `${rect.left + rect.width / 2 - 18}px`;
  ring.style.width = "36px";
  ring.style.height = "36px";
  ring.style.borderRadius = "999px";
  ring.style.border = "3px solid rgba(255,255,255,0.9)";
  ring.style.background = "rgba(81, 180, 255, 0.25)";
  ring.style.zIndex = "2147483646";
  ring.style.pointerEvents = "none";
  ring.animate(
    [
      { transform: "scale(0.6)", opacity: 0.95 },
      { transform: "scale(1.8)", opacity: 0 },
    ],
    { duration: 280, easing: "ease-out" },
  );
  document.documentElement.append(ring);
  window.setTimeout(() => ring.remove(), 320);
}

function invalidateSnapshot(snapshotId: string) {
  state.snapshots.delete(snapshotId);
}

function getPageContext(): GetPageContextResult {
  const snapshot = createPageSnapshot(state.tabId);
  state.snapshots.set(snapshot.snapshotId, snapshot);

  return {
    ok: true,
    kind: "success",
    output: snapshot,
    message: "Captured the current rendered page context.",
  };
}

function highlightElement(input: HighlightElementInput): HighlightElementResult {
  const found = findSnapshotElement(input.snapshotId, input.elementId);

  if (!found) {
    return {
      ok: false,
      kind: "needs_refresh",
      message: "That page snapshot is stale. Capture page context again first.",
    };
  }

  found.node.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  createHighlightLayer(found.node, input.message ?? "Focus here");
  window.setTimeout(() => clearHighlightLayer(), 2500);

  return {
    ok: true,
    kind: "success",
    output: { elementId: input.elementId },
    message: `Highlighted ${input.elementId}.`,
  };
}

async function clickElement(input: ClickElementInput): Promise<ClickElementResult> {
  const found = findSnapshotElement(input.snapshotId, input.elementId);

  if (!found) {
    return {
      ok: false,
      kind: "needs_refresh",
      message: "That page snapshot is stale. Capture page context again first.",
    };
  }

  if (!found.element.isInteractable) {
    return {
      ok: false,
      kind: "not_interactable",
      message: `${input.elementId} is not currently interactable.`,
    };
  }

  found.node.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  createHighlightLayer(found.node, `Buddy will click ${input.elementId}`);
  await new Promise((resolve) => window.setTimeout(resolve, 500));
  pulseClick(found.node);
  found.node.click();
  clearHighlightLayer();
  invalidateSnapshot(input.snapshotId);

  return {
    ok: true,
    kind: "success",
    output: {
      elementId: input.elementId,
      invalidatedSnapshotId: input.snapshotId,
    },
    message: `Clicked ${input.elementId}. Capture page context again before the next page action.`,
  };
}

async function fillFormField(
  input: FillFormFieldInput,
): Promise<FillFormFieldResult> {
  const found = findSnapshotElement(input.snapshotId, input.elementId);

  if (!found) {
    return {
      ok: false,
      kind: "needs_refresh",
      message: "That page snapshot is stale. Capture page context again first.",
    };
  }

  const { node } = found;
  node.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  createHighlightLayer(node, `Buddy will enter text into ${input.elementId}`);
  await new Promise((resolve) => window.setTimeout(resolve, 250));

  if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement) {
    node.focus();
    node.value = input.value;
    node.dispatchEvent(new Event("input", { bubbles: true }));
    node.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (node instanceof HTMLSelectElement) {
    node.value = input.value;
    node.dispatchEvent(new Event("change", { bubbles: true }));
  } else if (node.isContentEditable) {
    node.focus();
    node.textContent = input.value;
    node.dispatchEvent(new InputEvent("input", { bubbles: true, data: input.value }));
  } else {
    clearHighlightLayer();
    return {
      ok: false,
      kind: "unsupported",
      message: `${input.elementId} cannot be filled by Buddy.`,
    };
  }

  clearHighlightLayer();
  invalidateSnapshot(input.snapshotId);

  return {
    ok: true,
    kind: "success",
    output: {
      elementId: input.elementId,
      invalidatedSnapshotId: input.snapshotId,
      value: input.value,
    },
    message: `Filled ${input.elementId}. Capture page context again before the next page action.`,
  };
}

if (!window.__buddyBridgeReady) {
  window.__buddyBridgeReady = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "buddy:ping") {
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "buddy:toggle-ui") {
      if (state.overlayRoot) {
        removeOverlay();
        sendResponse({ ok: true });
        return;
      }

      mountOverlay(message.tabId as number);
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "buddy:page-command") {
      void (async () => {
        switch (message.toolName) {
          case "get_page_context":
            sendResponse(getPageContext());
            break;
          case "highlight_element":
            sendResponse(highlightElement(message.input as HighlightElementInput));
            break;
          case "click_element":
            sendResponse(await clickElement(message.input as ClickElementInput));
            break;
          case "fill_form_field":
            sendResponse(await fillFormField(message.input as FillFormFieldInput));
            break;
          default:
            sendResponse({
              ok: false,
              kind: "unsupported",
              message: `Unknown Buddy command: ${String(message.toolName)}`,
            });
        }
      })();
      return true;
    }

    return undefined;
  });
}
