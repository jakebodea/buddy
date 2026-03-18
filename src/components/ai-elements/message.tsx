import { BotIcon, UserRoundIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function Message({
  from,
  className,
  children,
}: {
  from: "assistant" | "user" | "system";
  className?: string;
  children: React.ReactNode;
}) {
  const isUser = from === "user";

  return (
    <div
      className={cn(
        "flex gap-3",
        isUser ? "justify-end" : "justify-start",
        className,
      )}
    >
      {!isUser ? <MessageAvatar from={from} /> : null}
      <div className={cn("max-w-[88%] space-y-2", isUser ? "items-end" : "items-start")}>
        <MessageContent from={from}>{children}</MessageContent>
      </div>
      {isUser ? <MessageAvatar from={from} /> : null}
    </div>
  );
}

export function MessageAvatar({ from }: { from: "assistant" | "user" | "system" }) {
  return (
    <div className="mt-1 flex size-8 items-center justify-center rounded-2xl bg-[rgba(15,23,42,0.06)] text-slate-700">
      {from === "user" ? <UserRoundIcon className="size-4" /> : <BotIcon className="size-4" />}
    </div>
  );
}

export function MessageContent({
  from,
  className,
  children,
}: {
  from: "assistant" | "user" | "system";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-[26px] px-4 py-3 shadow-sm",
        from === "user"
          ? "bg-[linear-gradient(135deg,#0f8bff,#16c6a5)] text-white"
          : "bg-white/90 text-slate-900 ring-1 ring-[rgba(15,23,42,0.06)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function MessageHeader({
  label,
  children,
}: {
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <Badge>{label}</Badge>
      {children}
    </div>
  );
}
