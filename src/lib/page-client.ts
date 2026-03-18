import { sendRuntimeMessage } from "@/lib/messages";
import type {
  BuddyToolName,
  ClickElementInput,
  ClickElementResult,
  FillFormFieldInput,
  FillFormFieldResult,
  GetPageContextResult,
  HighlightElementInput,
  HighlightElementResult,
} from "@/lib/types";

export type ActiveTabInfo = {
  id: number;
  title: string;
  url: string;
};

export async function getActiveTabInfo() {
  return sendRuntimeMessage<ActiveTabInfo>({
    type: "buddy:get-active-tab",
  });
}

export async function getTabInfo(tabId: number) {
  return sendRuntimeMessage<ActiveTabInfo>({
    type: "buddy:get-tab-info",
    tabId,
  });
}

export async function openBuddyWindow(tabId: number) {
  return sendRuntimeMessage({
    type: "buddy:open-window",
    tabId,
  });
}

export async function invokePageTool<TInput, TResult>(
  tabId: number,
  toolName: BuddyToolName,
  input: TInput,
) {
  return sendRuntimeMessage<TResult>({
    type: "buddy:page-command",
    tabId,
    toolName,
    input,
  });
}

export const pageToolClient = {
  getPageContext(tabId: number) {
    return invokePageTool<Record<string, never>, GetPageContextResult>(
      tabId,
      "get_page_context",
      {},
    );
  },
  highlightElement(tabId: number, input: HighlightElementInput) {
    return invokePageTool<HighlightElementInput, HighlightElementResult>(
      tabId,
      "highlight_element",
      input,
    );
  },
  clickElement(tabId: number, input: ClickElementInput) {
    return invokePageTool<ClickElementInput, ClickElementResult>(
      tabId,
      "click_element",
      input,
    );
  },
  fillFormField(tabId: number, input: FillFormFieldInput) {
    return invokePageTool<FillFormFieldInput, FillFormFieldResult>(
      tabId,
      "fill_form_field",
      input,
    );
  },
};
