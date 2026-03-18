import { computeAccessibleName } from "dom-accessibility-api";
import {
  BUDDY_ELEMENT_ID_ATTRIBUTE,
  BUDDY_HIGHLIGHT_ID,
  BUDDY_SNAPSHOT_ID_ATTRIBUTE,
} from "@/lib/constants";
import type { PageElement, PageSnapshot } from "@/lib/types";

type SnapshotState = {
  nextId: number;
  elements: PageElement[];
  lines: string[];
  snapshotId: string;
};

const MEANINGFUL_TAGS = new Set([
  "a",
  "article",
  "button",
  "dialog",
  "form",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "input",
  "label",
  "li",
  "main",
  "nav",
  "option",
  "p",
  "section",
  "select",
  "summary",
  "table",
  "td",
  "textarea",
  "th",
  "tr",
  "ul",
  "ol",
]);

const INTERACTIVE_TAGS = new Set([
  "a",
  "button",
  "input",
  "label",
  "option",
  "select",
  "summary",
  "textarea",
]);

const SKIP_TAGS = new Set(["script", "style", "noscript", "template"]);

function isHTMLElement(node: Node): node is HTMLElement {
  return node instanceof HTMLElement;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim();
}

export function getElementRect(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return {
    top: Math.round(rect.top),
    left: Math.round(rect.left),
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
}

export function clearBuddyElementTags() {
  document
    .querySelectorAll<HTMLElement>(
      `[${BUDDY_ELEMENT_ID_ATTRIBUTE}], [${BUDDY_SNAPSHOT_ID_ATTRIBUTE}]`,
    )
    .forEach((element) => {
      element.removeAttribute(BUDDY_ELEMENT_ID_ATTRIBUTE);
      element.removeAttribute(BUDDY_SNAPSHOT_ID_ATTRIBUTE);
    });
}

export function isRenderedElement(element: HTMLElement): boolean {
  if (element.getAttribute("aria-hidden") === "true" || element.hidden) {
    return false;
  }

  if (element.id === BUDDY_HIGHLIGHT_ID) {
    return false;
  }

  const style = window.getComputedStyle(element);
  if (
    style.display === "none" ||
    style.visibility === "hidden" ||
    style.opacity === "0"
  ) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  return rect.width > 0 || rect.height > 0;
}

function getRole(element: HTMLElement): string | null {
  return element.getAttribute("role") ?? null;
}

function getType(element: HTMLElement): string | null {
  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLButtonElement
  ) {
    return element.type || null;
  }

  return null;
}

function getSelectorHints(element: HTMLElement): string[] {
  const hints = [
    element.id ? `#${element.id}` : null,
    element.getAttribute("name"),
    element.getAttribute("aria-label"),
    element.getAttribute("data-testid"),
  ].filter(Boolean) as string[];

  return hints.slice(0, 4);
}

function getDirectText(element: HTMLElement): string {
  const text = Array.from(element.childNodes)
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => normalizeText(node.textContent))
    .filter(Boolean)
    .join(" ");

  return normalizeText(text);
}

function isInteractable(element: HTMLElement): boolean {
  if (element instanceof HTMLInputElement) {
    return element.type !== "hidden" && !element.disabled;
  }

  if (
    element instanceof HTMLButtonElement ||
    element instanceof HTMLSelectElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLAnchorElement
  ) {
    return !("disabled" in element && element.disabled);
  }

  return (
    INTERACTIVE_TAGS.has(element.tagName.toLowerCase()) ||
    element.isContentEditable ||
    element.getAttribute("role") === "button"
  );
}

function describeElement(element: HTMLElement, elementId: string): string | null {
  const tagName = element.tagName.toLowerCase();
  const label = normalizeText(computeAccessibleName(element));

  // For form controls use label/placeholder; for everything else use only
  // direct text nodes so we don't duplicate text from child elements.
  let text: string;
  if (tagName === "input" || tagName === "textarea" || tagName === "select") {
    text = normalizeText(label || element.getAttribute("placeholder") || "");
  } else {
    const direct = normalizeText(getDirectText(element));
    text = direct || (element.children.length === 0 ? normalizeText(element.innerText || label) : label);
  }

  if (!text && !MEANINGFUL_TAGS.has(tagName) && !isInteractable(element)) {
    return null;
  }

  if (tagName.startsWith("h")) {
    const depth = Number.parseInt(tagName.charAt(1), 10);
    return `${"#".repeat(Math.max(1, Math.min(depth, 6)))} [${elementId}] ${text || label || tagName}`;
  }

  if (tagName === "a") {
    return `- [${elementId}] link: ${text || label || "link"}`;
  }

  if (tagName === "button") {
    return `- [${elementId}] button: ${text || label || "button"}`;
  }

  if (tagName === "input") {
    const input = element as HTMLInputElement;
    return `- [${elementId}] input(${input.type || "text"}): ${text || input.value || "empty"}`;
  }

  if (tagName === "textarea") {
    const textarea = element as HTMLTextAreaElement;
    return `- [${elementId}] textarea: ${text || textarea.value || "empty"}`;
  }

  if (tagName === "select") {
    const select = element as HTMLSelectElement;
    const selected = normalizeText(
      select.selectedOptions[0]?.textContent || select.value,
    );
    return `- [${elementId}] select: ${text || selected || "empty"}`;
  }

  if (tagName === "label") {
    return `- [${elementId}] label: ${text || label || "label"}`;
  }

  if (tagName === "li") {
    return `- [${elementId}] ${text || label || "list item"}`;
  }

  if (tagName === "dialog") {
    return `> [${elementId}] dialog: ${text || label || "dialog"}`;
  }

  if (tagName === "table") {
    return `> [${elementId}] table`;
  }

  if (tagName === "tr") {
    return `- [${elementId}] row`;
  }

  if (tagName === "td" || tagName === "th") {
    return `- [${elementId}] cell: ${text || label || "cell"}`;
  }

  if (tagName === "p") {
    return `[${elementId}] ${text || label || "paragraph"}`;
  }

  if (tagName === "summary") {
    return `- [${elementId}] summary: ${text || label || "summary"}`;
  }

  if (text) {
    return `[${elementId}] ${text}`;
  }

  if (label) {
    return `[${elementId}] ${label}`;
  }

  if (MEANINGFUL_TAGS.has(tagName) || isInteractable(element)) {
    return `[${elementId}] ${tagName}`;
  }

  return null;
}

function createPageElement(element: HTMLElement, id: string): PageElement {
  return {
    id,
    tagName: element.tagName.toLowerCase(),
    role: getRole(element),
    type: getType(element),
    text: normalizeText(element.innerText || getDirectText(element)),
    label: normalizeText(computeAccessibleName(element)) || null,
    selectorHints: getSelectorHints(element),
    rect: getElementRect(element),
    isInteractable: isInteractable(element),
  };
}

function tagSnapshotElement(
  element: HTMLElement,
  elementId: string,
  snapshotId: string,
) {
  element.setAttribute(BUDDY_ELEMENT_ID_ATTRIBUTE, elementId);
  element.setAttribute(BUDDY_SNAPSHOT_ID_ATTRIBUTE, snapshotId);
}

function walkElement(element: HTMLElement, state: SnapshotState) {
  const tagName = element.tagName.toLowerCase();
  if (SKIP_TAGS.has(tagName) || !isRenderedElement(element)) {
    return;
  }

  const lineNeeded =
    MEANINGFUL_TAGS.has(tagName) ||
    isInteractable(element) ||
    normalizeText(getDirectText(element)).length > 0;

  let elementId: string | null = null;

  if (lineNeeded) {
    elementId = `e${state.nextId}`;
    state.nextId += 1;
    tagSnapshotElement(element, elementId, state.snapshotId);
    state.elements.push(createPageElement(element, elementId));
    const line = describeElement(element, elementId);
    if (line) {
      state.lines.push(line);
    }
  }

  for (const child of Array.from(element.children)) {
    if (isHTMLElement(child)) {
      walkElement(child, state);
    }
  }
}

export function createPageSnapshot(tabId: number | null): PageSnapshot {
  clearBuddyElementTags();
  const snapshotId = crypto.randomUUID();
  const state: SnapshotState = {
    nextId: 1,
    elements: [],
    lines: [],
    snapshotId,
  };

  if (document.body) {
    walkElement(document.body, state);
  }

  return {
    snapshotId,
    tabId,
    url: window.location.href,
    title: document.title,
    capturedAt: new Date().toISOString(),
    markdownLikeView: state.lines.join("\n"),
    elements: state.elements,
  };
}
