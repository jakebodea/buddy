import type { UIMessage } from "ai";

export type ToolResultKind =
  | "success"
  | "needs_refresh"
  | "not_found"
  | "not_interactable"
  | "unsupported"
  | "permission_error";

export type PageElement = {
  id: string;
  tagName: string;
  role: string | null;
  type: string | null;
  text: string;
  label: string | null;
  selectorHints: string[];
  rect: {
    top: number;
    left: number;
    width: number;
    height: number;
  };
  isInteractable: boolean;
};

export type PageSnapshot = {
  snapshotId: string;
  tabId: number | null;
  url: string;
  title: string;
  capturedAt: string;
  markdownLikeView: string;
  elements: PageElement[];
};

export type ToolResult<TOutput = unknown> = {
  ok: boolean;
  kind: ToolResultKind;
  output?: TOutput;
  message: string;
};

export type GetPageContextResult = ToolResult<PageSnapshot>;

export type HighlightElementInput = {
  snapshotId: string;
  elementId: string;
  message?: string;
};

export type ClickElementInput = {
  snapshotId: string;
  elementId: string;
};

export type FillFormFieldInput = {
  snapshotId: string;
  elementId: string;
  value: string;
};

export type HighlightElementResult = ToolResult<{
  elementId: string;
}>;

export type ClickElementResult = ToolResult<{
  elementId: string;
  invalidatedSnapshotId: string;
}>;

export type FillFormFieldResult = ToolResult<{
  elementId: string;
  invalidatedSnapshotId: string;
  value: string;
}>;

export type BuddyToolName =
  | "get_page_context"
  | "highlight_element"
  | "click_element"
  | "fill_form_field";

export type BuddySettings = {
  openAiApiKey: string;
  defaultModel: string;
  debugMode: boolean;
};

export type ToolTrace = {
  id: string;
  tabId: number;
  toolName: BuddyToolName;
  input: unknown;
  result: unknown;
  createdAt: string;
};

export type PendingAction =
  | {
      toolName: "click_element";
      input: ClickElementInput;
    }
  | {
      toolName: "fill_form_field";
      input: FillFormFieldInput;
    };

export type TabSessionState = {
  tabId: number;
  messages: UIMessage[];
  latestSnapshot: Pick<PageSnapshot, "snapshotId" | "url" | "title" | "capturedAt"> | null;
  pendingConfirmation: PendingAction | null;
  toolTraces: ToolTrace[];
};

export type RuntimeEnvelope =
  | {
      type: "buddy:get-active-tab";
    }
  | {
      type: "buddy:get-tab-info";
      tabId: number;
    }
  | {
      type: "buddy:open-window";
      tabId: number;
    }
  | {
      type: "buddy:page-command";
      tabId: number;
      toolName: BuddyToolName;
      input: unknown;
    };

export type RuntimeResponse =
  | {
      ok: true;
      tabId?: number;
      payload?: unknown;
    }
  | {
      ok: false;
      error: string;
    };
