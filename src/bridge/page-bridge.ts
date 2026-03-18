import {
  BUDDY_ELEMENT_ID_ATTRIBUTE,
  BUDDY_HIGHLIGHT_ID,
  BUDDY_SNAPSHOT_ID_ATTRIBUTE,
} from "@/lib/constants";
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
import { clearBuddyElementTags, createPageSnapshot } from "./serializer";

type PageBridgeState = {
  snapshots: Map<string, PageSnapshot>;
};

declare global {
  interface Window {
    __buddyPageBridgeState__?: PageBridgeState;
    __buddyPageBridgeReady__?: boolean;
  }
}

const state =
  window.__buddyPageBridgeState__ ??
  (window.__buddyPageBridgeState__ = {
    snapshots: new Map(),
  });

let activeHighlightRaf = 0;

function clearHighlightLayer() {
  cancelAnimationFrame(activeHighlightRaf);
  document.getElementById(BUDDY_HIGHLIGHT_ID)?.remove();
}

function fadeOutHighlightLayer() {
  cancelAnimationFrame(activeHighlightRaf);
  const layer = document.getElementById(BUDDY_HIGHLIGHT_ID);
  if (!layer) return;
  layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out" })
    .addEventListener("finish", () => layer.remove());
}

function escapeAttributeValue(value: string) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }

  return value.replace(/["\\]/g, "\\$&");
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

  const selector = `[${BUDDY_ELEMENT_ID_ATTRIBUTE}="${escapeAttributeValue(elementId)}"][${BUDDY_SNAPSHOT_ID_ATTRIBUTE}="${escapeAttributeValue(snapshotId)}"]`;
  const node = document.querySelector<HTMLElement>(selector);

  return node ? { snapshot, element, node } : null;
}

function injectBuddyStyles() {
  if (document.getElementById("buddy-injected-styles")) return;
  const style = document.createElement("style");
  style.id = "buddy-injected-styles";
  style.textContent = `
    @keyframes buddy-spotlight-in {
      from { opacity: 0; transform: scale(0.92); }
      to   { opacity: 1; transform: scale(1); }
    }
    @keyframes buddy-tooltip-in {
      from { opacity: 0; transform: translateY(6px); }
      to   { opacity: 1; transform: translateY(0); }
    }
    @keyframes buddy-pulse-ring {
      0%   { transform: scale(0.5); opacity: 0.9; }
      100% { transform: scale(2.2); opacity: 0; }
    }
    @keyframes buddy-pulse-dot {
      0%   { transform: scale(0); opacity: 1; }
      50%  { transform: scale(1); opacity: 0.8; }
      100% { transform: scale(0.6); opacity: 0; }
    }
    @keyframes buddy-border-glow {
      0%, 100% { border-color: rgba(124, 105, 255, 0.8); box-shadow: 0 0 0 9999px rgba(0,0,0,0.72), 0 0 12px 2px rgba(124, 105, 255, 0.25); }
      50%      { border-color: rgba(124, 105, 255, 1);   box-shadow: 0 0 0 9999px rgba(0,0,0,0.72), 0 0 20px 4px rgba(124, 105, 255, 0.4); }
    }
  `;
  document.documentElement.append(style);
}

/**
 * Scrolls the target into view and waits for the scroll to settle
 * (i.e. the element's viewport position stops changing).
 */
function scrollIntoViewAndWait(target: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    target.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });

    let lastTop = target.getBoundingClientRect().top;
    let stableFrames = 0;

    function check() {
      const currentTop = target.getBoundingClientRect().top;
      if (Math.abs(currentTop - lastTop) < 1) {
        stableFrames++;
      } else {
        stableFrames = 0;
      }
      lastTop = currentTop;

      // Consider scroll settled after 3 consecutive stable frames
      if (stableFrames >= 3) {
        resolve();
      } else {
        requestAnimationFrame(check);
      }
    }

    requestAnimationFrame(check);
  });
}

function createHighlightLayer(target: HTMLElement, message: string) {
  clearHighlightLayer();
  injectBuddyStyles();

  const pad = 6;
  const rect = target.getBoundingClientRect();

  // ── Root layer ──
  const layer = document.createElement("div");
  layer.id = BUDDY_HIGHLIGHT_ID;
  Object.assign(layer.style, {
    position: "fixed", inset: "0",
    pointerEvents: "none", zIndex: "2147483645",
  });

  // ── Spotlight ──
  const spotlight = document.createElement("div");
  Object.assign(spotlight.style, {
    position: "fixed",
    top:    `${rect.top - pad}px`,
    left:   `${rect.left - pad}px`,
    width:  `${rect.width + pad * 2}px`,
    height: `${rect.height + pad * 2}px`,
    borderRadius: "10px",
    border: "2px solid rgba(124, 105, 255, 0.85)",
    boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.72), 0 0 16px 3px rgba(124, 105, 255, 0.3)",
    animation: "buddy-spotlight-in 220ms ease-out, buddy-border-glow 2s ease-in-out infinite",
  });

  // ── Tooltip ──
  const tooltip = document.createElement("div");
  tooltip.textContent = message;
  const tooltipGap = 10; // min px between spotlight edge and tooltip

  Object.assign(tooltip.style, {
    position: "fixed",
    top: "0px", left: "0px", // positioned after first measure
    visibility: "hidden",     // hidden until placed
    maxWidth: "280px",
    padding: "8px 14px",
    borderRadius: "10px",
    background: "rgba(255, 255, 255, 0.97)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    color: "#1a1a2e",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif",
    fontSize: "13px",
    fontWeight: "500",
    lineHeight: "1.4",
    letterSpacing: "-0.01em",
    boxShadow: "0 8px 32px rgba(0, 0, 0, 0.16), 0 1px 3px rgba(0, 0, 0, 0.08)",
    border: "1px solid rgba(124, 105, 255, 0.25)",
    animation: "buddy-tooltip-in 250ms ease-out 80ms both",
  });

  // ── Buddy brand pill ──
  const pill = document.createElement("span");
  pill.textContent = "Buddy";
  Object.assign(pill.style, {
    display: "inline-block",
    marginRight: "6px",
    padding: "1px 7px",
    borderRadius: "6px",
    background: "rgba(124, 105, 255, 0.12)",
    color: "rgba(100, 80, 220, 1)",
    fontSize: "10px",
    fontWeight: "700",
    letterSpacing: "0.03em",
    textTransform: "uppercase" as const,
    verticalAlign: "middle",
  });
  tooltip.prepend(pill);

  layer.append(spotlight, tooltip);
  document.documentElement.append(layer);

  /** Place tooltip above or below the spotlight, ensuring no overlap. */
  function positionTooltip(elemRect: DOMRect) {
    const th = tooltip.offsetHeight || 36;
    const spotTop = elemRect.top - pad;
    const spotBottom = elemRect.bottom + pad;
    const spaceAbove = spotTop - tooltipGap;
    const spaceBelow = window.innerHeight - spotBottom - tooltipGap;

    let top: number;
    if (spaceAbove >= th) {
      // Fits above
      top = spotTop - tooltipGap - th;
    } else if (spaceBelow >= th) {
      // Fits below
      top = spotBottom + tooltipGap;
    } else {
      // Not enough room either side — push to whichever has more space
      top = spaceAbove > spaceBelow
        ? Math.max(8, spotTop - tooltipGap - th)
        : spotBottom + tooltipGap;
    }

    tooltip.style.top  = `${top}px`;
    tooltip.style.left = `${Math.max(12, Math.min(elemRect.left, window.innerWidth - 300))}px`;
    tooltip.style.visibility = "visible";
  }

  // Initial placement
  positionTooltip(rect);

  // ── Position-tracking loop ──
  function trackPosition() {
    if (!document.getElementById(BUDDY_HIGHLIGHT_ID)) return;

    const r = target.getBoundingClientRect();
    spotlight.style.top    = `${r.top - pad}px`;
    spotlight.style.left   = `${r.left - pad}px`;
    spotlight.style.width  = `${r.width + pad * 2}px`;
    spotlight.style.height = `${r.height + pad * 2}px`;

    positionTooltip(r);

    activeHighlightRaf = requestAnimationFrame(trackPosition);
  }

  cancelAnimationFrame(activeHighlightRaf);
  activeHighlightRaf = requestAnimationFrame(trackPosition);
}

function pulseClick(target: HTMLElement) {
  injectBuddyStyles();

  const rect = target.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  // Outer expanding ring
  const ring = document.createElement("div");
  Object.assign(ring.style, {
    position: "fixed",
    top:  `${cy - 20}px`,
    left: `${cx - 20}px`,
    width: "40px", height: "40px",
    borderRadius: "999px",
    border: "2.5px solid rgba(124, 105, 255, 0.8)",
    background: "transparent",
    zIndex: "2147483646",
    pointerEvents: "none",
    animation: "buddy-pulse-ring 400ms ease-out forwards",
  });

  // Inner dot
  const dot = document.createElement("div");
  Object.assign(dot.style, {
    position: "fixed",
    top:  `${cy - 6}px`,
    left: `${cx - 6}px`,
    width: "12px", height: "12px",
    borderRadius: "999px",
    background: "rgba(124, 105, 255, 0.7)",
    zIndex: "2147483646",
    pointerEvents: "none",
    animation: "buddy-pulse-dot 350ms ease-out forwards",
  });

  document.documentElement.append(ring, dot);
  window.setTimeout(() => { ring.remove(); dot.remove(); }, 450);
}

function invalidateSnapshot(snapshotId: string) {
  state.snapshots.delete(snapshotId);
  clearBuddyElementTags();
}

function getPageContext(tabId: number | null): GetPageContextResult {
  const snapshot = createPageSnapshot(tabId);
  state.snapshots.clear();
  state.snapshots.set(snapshot.snapshotId, snapshot);

  return {
    ok: true,
    kind: "success",
    output: snapshot,
    message: "Captured the current rendered page context.",
  };
}

async function highlightElement(input: HighlightElementInput): Promise<HighlightElementResult> {
  const found = findSnapshotElement(input.snapshotId, input.elementId);

  if (!found) {
    return {
      ok: false,
      kind: "needs_refresh",
      message: "That page snapshot is stale. Capture page context again first.",
    };
  }

  await scrollIntoViewAndWait(found.node);
  createHighlightLayer(found.node, input.message ?? "Focus here");
  window.setTimeout(() => fadeOutHighlightLayer(), 3500);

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

  await scrollIntoViewAndWait(found.node);
  createHighlightLayer(found.node, `Clicking this element`);
  await new Promise((resolve) => window.setTimeout(resolve, 1000));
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
  await scrollIntoViewAndWait(node);
  createHighlightLayer(node, `Filling this field`);
  await new Promise((resolve) => window.setTimeout(resolve, 1000));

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

if (!window.__buddyPageBridgeReady__) {
  window.__buddyPageBridgeReady__ = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === "buddy:ping") {
      sendResponse({ ok: true });
      return;
    }

    if (message.type === "buddy:page-command") {
      void (async () => {
        try {
          switch (message.toolName) {
            case "get_page_context":
              sendResponse(getPageContext(message.tabId as number | null));
              break;
            case "highlight_element":
              sendResponse(await highlightElement(message.input as HighlightElementInput));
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
        } catch (err) {
          sendResponse({
            ok: false,
            kind: "permission_error" as const,
            message: `Page bridge error: ${err instanceof Error ? err.message : String(err)}`,
          });
        }
      })();
      return true;
    }

    return undefined;
  });
}
