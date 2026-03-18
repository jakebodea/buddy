import { CheckCircle2Icon, CircleSlash2Icon, HammerIcon, HourglassIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, formatJson } from "@/lib/utils";

type ToolCardState =
  | "input-streaming"
  | "input-available"
  | "approval-requested"
  | "approval-responded"
  | "output-available"
  | "output-error"
  | "output-denied";

export function ToolCard({
  name,
  state,
  input,
  output,
  errorText,
  onApprove,
  onDeny,
}: {
  name: string;
  state: ToolCardState;
  input: unknown;
  output?: unknown;
  errorText?: string;
  onApprove?: () => void;
  onDeny?: () => void;
}) {
  const statusLabel =
    state === "approval-requested"
      ? "Awaiting approval"
      : state === "output-available"
        ? "Completed"
        : state === "output-error"
          ? "Failed"
          : state === "output-denied"
            ? "Denied"
            : state === "approval-responded"
              ? "Approval sent"
              : "Running";

  return (
    <div className="rounded-3xl border border-[rgba(15,23,42,0.08)] bg-[rgba(247,249,252,0.92)] p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-2xl bg-white text-slate-700">
            {state === "output-available" ? (
              <CheckCircle2Icon className="size-4 text-emerald-600" />
            ) : state === "output-error" || state === "output-denied" ? (
              <CircleSlash2Icon className="size-4 text-rose-600" />
            ) : state === "approval-requested" ? (
              <HourglassIcon className="size-4 text-amber-600" />
            ) : (
              <HammerIcon className="size-4 text-sky-600" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{name}</p>
            <p className="text-xs text-slate-500">{statusLabel}</p>
          </div>
        </div>
      </div>
      <div className="grid gap-3">
        <pre className={cn("overflow-x-auto rounded-2xl bg-slate-950 p-3 text-xs text-slate-100")}>
          {formatJson(input)}
        </pre>
        {output ? (
          <pre className="overflow-x-auto rounded-2xl bg-white p-3 text-xs text-slate-800 ring-1 ring-[rgba(15,23,42,0.08)]">
            {formatJson(output)}
          </pre>
        ) : null}
        {errorText ? (
          <div className="rounded-2xl bg-[rgba(217,72,95,0.08)] p-3 text-xs text-rose-700">
            {errorText}
          </div>
        ) : null}
        {state === "approval-requested" ? (
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={onApprove} type="button">
              Approve
            </Button>
            <Button size="sm" variant="outline" onClick={onDeny} type="button">
              Deny
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
