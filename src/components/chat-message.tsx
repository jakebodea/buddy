import { isToolUIPart, type UIMessage } from "ai";
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "@/components/ai-elements/reasoning";
import {
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components/ai-elements/tool";
import {
  Confirmation,
  ConfirmationActions,
  ConfirmationAction,
  ConfirmationRequest,
  ConfirmationTitle,
  ConfirmationAccepted,
  ConfirmationRejected,
} from "@/components/ai-elements/confirmation";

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
      <MessageContent>
        {message.parts.map((part, index) => {
          if (part.type === "text") {
            return (
              <MessageResponse key={`${message.id}-${index}`}>
                {part.text}
              </MessageResponse>
            );
          }

          if (part.type === "reasoning") {
            return (
              <Reasoning key={`${message.id}-${index}`} defaultOpen={false}>
                <ReasoningTrigger />
                <ReasoningContent>{part.text}</ReasoningContent>
              </Reasoning>
            );
          }

          if (isToolUIPart(part)) {
            const toolName = part.type.replace("tool-", "");
            const approval =
              "approval" in part ? part.approval : undefined;
            return (
              <div key={`${message.id}-${index}`} className="w-full">
                <Tool>
                  <ToolHeader type={part.type as `tool-${string}`} state={part.state} />
                  <ToolContent>
                    <ToolInput input={part.input} />
                    <ToolOutput
                      output={"output" in part ? part.output : undefined}
                      errorText={"errorText" in part ? part.errorText : undefined}
                    />
                  </ToolContent>
                </Tool>
                <Confirmation
                  approval={approval}
                  state={part.state}
                >
                  <ConfirmationRequest>
                    <ConfirmationTitle>
                      Allow <strong>{toolName}</strong> to run?
                    </ConfirmationTitle>
                    <ConfirmationActions>
                      <ConfirmationAction
                        variant="outline"
                        onClick={() => approval && onDeny(approval.id)}
                      >
                        Deny
                      </ConfirmationAction>
                      <ConfirmationAction
                        onClick={() => approval && onApprove(approval.id)}
                      >
                        Approve
                      </ConfirmationAction>
                    </ConfirmationActions>
                  </ConfirmationRequest>
                  <ConfirmationAccepted>
                    <ConfirmationTitle className="text-emerald-700">
                      Approved
                    </ConfirmationTitle>
                  </ConfirmationAccepted>
                  <ConfirmationRejected>
                    <ConfirmationTitle className="text-destructive">
                      Denied by user
                    </ConfirmationTitle>
                  </ConfirmationRejected>
                </Confirmation>
              </div>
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
              <div key={`${message.id}-${index}`} className="w-full">
                <Tool>
                  <ToolHeader
                    type={dynamicPart.type}
                    state={dynamicPart.state}
                    toolName={dynamicPart.toolName}
                  />
                  <ToolContent>
                    <ToolInput input={dynamicPart.input} />
                    <ToolOutput
                      output={"output" in dynamicPart ? dynamicPart.output : undefined}
                      errorText={"errorText" in dynamicPart ? dynamicPart.errorText : undefined}
                    />
                  </ToolContent>
                </Tool>
                <Confirmation
                  approval={dynamicPart.approval}
                  state={dynamicPart.state}
                >
                  <ConfirmationRequest>
                    <ConfirmationTitle>
                      Allow <strong>{dynamicPart.toolName}</strong> to run?
                    </ConfirmationTitle>
                    <ConfirmationActions>
                      <ConfirmationAction
                        variant="outline"
                        onClick={() => approvalId && onDeny(approvalId)}
                      >
                        Deny
                      </ConfirmationAction>
                      <ConfirmationAction
                        onClick={() => approvalId && onApprove(approvalId)}
                      >
                        Approve
                      </ConfirmationAction>
                    </ConfirmationActions>
                  </ConfirmationRequest>
                  <ConfirmationAccepted>
                    <ConfirmationTitle className="text-emerald-700">
                      Approved
                    </ConfirmationTitle>
                  </ConfirmationAccepted>
                  <ConfirmationRejected>
                    <ConfirmationTitle className="text-destructive">
                      Denied by user
                    </ConfirmationTitle>
                  </ConfirmationRejected>
                </Confirmation>
              </div>
            );
          }

          return null;
        })}
      </MessageContent>
    </Message>
  );
}
