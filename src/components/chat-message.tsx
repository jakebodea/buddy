import { isToolUIPart, type UIMessage } from "ai";
import { Message, MessageHeader } from "@/components/ai-elements/message";
import { Response } from "@/components/ai-elements/response";
import { ToolCard } from "@/components/ai-elements/tool";

export function ChatMessage({
  message,
  onApprove,
  onDeny,
}: {
  message: UIMessage;
  onApprove: (approvalId: string) => void;
  onDeny: (approvalId: string) => void;
}) {
  return (
    <Message from={message.role}>
      {message.parts.map((part, index) => {
        if (part.type === "text") {
          return (
            <Response key={`${message.id}-${index}`}>{part.text}</Response>
          );
        }

        if (part.type === "reasoning") {
          return (
            <details
              key={`${message.id}-${index}`}
              className="rounded-2xl bg-[rgba(15,23,42,0.04)] px-3 py-2 text-xs text-slate-600"
            >
              <summary className="cursor-pointer font-medium">Reasoning</summary>
              <div className="mt-2 whitespace-pre-wrap leading-5">{part.text}</div>
            </details>
          );
        }

        if (isToolUIPart(part)) {
          return (
            <ToolCard
              key={`${message.id}-${index}`}
              name={part.type.replace("tool-", "")}
              state={part.state}
              input={part.input}
              output={"output" in part ? part.output : undefined}
              errorText={"errorText" in part ? part.errorText : undefined}
              onApprove={
                part.state === "approval-requested"
                  ? () => onApprove(part.approval.id)
                  : undefined
              }
              onDeny={
                part.state === "approval-requested"
                  ? () => onDeny(part.approval.id)
                  : undefined
              }
            />
          );
        }

        if ((part as { type: string }).type === "dynamic-tool") {
          const dynamicPart = part as unknown as {
            type: "dynamic-tool";
            toolName: string;
            state:
              | "input-streaming"
              | "input-available"
              | "approval-requested"
              | "approval-responded"
              | "output-available"
              | "output-error"
              | "output-denied";
            input: unknown;
            output?: unknown;
            errorText?: string;
            approval?: { id: string };
          };
          const approvalId = dynamicPart.approval?.id;
          return (
            <ToolCard
              key={`${message.id}-${index}`}
              name={dynamicPart.toolName}
              state={dynamicPart.state}
              input={dynamicPart.input}
              output={"output" in dynamicPart ? dynamicPart.output : undefined}
              errorText={"errorText" in dynamicPart ? dynamicPart.errorText : undefined}
              onApprove={
                dynamicPart.state === "approval-requested" && approvalId
                  ? () => onApprove(approvalId)
                  : undefined
              }
              onDeny={
                dynamicPart.state === "approval-requested" && approvalId
                  ? () => onDeny(approvalId)
                  : undefined
              }
            />
          );
        }

        return null;
      })}
      {message.role === "assistant" ? (
        <MessageHeader label="Buddy" />
      ) : null}
    </Message>
  );
}
