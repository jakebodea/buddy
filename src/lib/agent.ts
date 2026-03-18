import { createOpenAI } from "@ai-sdk/openai";
import { DirectChatTransport, stepCountIs, ToolLoopAgent, type UIMessage } from "ai";
import { z } from "zod";
import { MAX_TOOL_STEPS } from "@/lib/constants";
import { pageToolClient } from "@/lib/page-client";
import { getTabSession, updateTabSession } from "@/lib/storage";
import type {
  ClickElementInput,
  FillFormFieldInput,
  HighlightElementInput,
  PageSnapshot,
} from "@/lib/types";

type AgentOptions = {
  apiKey: string;
  modelId: string;
  tabId: number;
};

async function syncSnapshot(tabId: number, snapshot: PageSnapshot | null) {
  await updateTabSession(tabId, {
    latestSnapshot: snapshot
      ? {
          snapshotId: snapshot.snapshotId,
          url: snapshot.url,
          title: snapshot.title,
          capturedAt: snapshot.capturedAt,
        }
      : null,
  });
}

export function createBuddyTransport({ apiKey, modelId, tabId }: AgentOptions) {
  const provider = createOpenAI({ apiKey });

  const agent = new ToolLoopAgent({
    model: provider.responses(modelId),
    stopWhen: stepCountIs(MAX_TOOL_STEPS),
    instructions: [
      "You are Buddy, an accessibility-first browsing assistant.",
      "Use get_page_context before suggesting or taking page actions.",
      "Think in terms of visible rendered content, labels, and controls as the user would see them.",
      "Use highlight_element when guiding the user to a target on the page.",
      "For click_element and fill_form_field, always rely on the latest snapshotId returned by get_page_context.",
      "After click_element or fill_form_field, the old snapshot is invalid. Call get_page_context again before the next page action.",
      "When the user intent is ambiguous, explain what you found and ask a concise follow-up question instead of guessing.",
    ].join("\n"),
    tools: {
      get_page_context: {
        description:
          "Capture the rendered DOM in visual order with Buddy element IDs and metadata for the current page.",
        inputSchema: z.object({}),
        execute: async () => {
          const result = await pageToolClient.getPageContext(tabId);
          if (result.ok && result.output) {
            await syncSnapshot(tabId, result.output);
          }
          return result;
        },
      },
      highlight_element: {
        description:
          "Dim the page and spotlight a Buddy element with a helper message for the user.",
        inputSchema: z.object({
          snapshotId: z.string(),
          elementId: z.string(),
          message: z.string().optional(),
        }),
        execute: async (input: HighlightElementInput) =>
          pageToolClient.highlightElement(tabId, input),
      },
      click_element: {
        description:
          "Click a Buddy element on the page after user approval. Only use for interactable controls.",
        inputSchema: z.object({
          snapshotId: z.string(),
          elementId: z.string(),
        }),
        // needsApproval: async () => true,
        execute: async (input: ClickElementInput) => {
          const result = await pageToolClient.clickElement(tabId, input);
          if (result.ok) {
            await syncSnapshot(tabId, null);
          }
          return result;
        },
      },
      fill_form_field: {
        description:
          "Fill a text-like form field on the page after user approval, using the Buddy element ID and a string value.",
        inputSchema: z.object({
          snapshotId: z.string(),
          elementId: z.string(),
          value: z.string(),
        }),
        // needsApproval: async () => true,
        execute: async (input: FillFormFieldInput) => {
          const result = await pageToolClient.fillFormField(tabId, input);
          if (result.ok) {
            await syncSnapshot(tabId, null);
          }
          return result;
        },
      },
    },
  });

  return new DirectChatTransport({
    agent,
    sendReasoning: true,
  });
}

export async function getInitialMessages(tabId: number): Promise<UIMessage[]> {
  return (await getTabSession(tabId)).messages;
}
