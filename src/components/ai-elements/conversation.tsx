import { ArrowDownIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Conversation({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("relative flex h-full min-h-0 flex-1 flex-col overflow-hidden", className)}>
      {children}
    </div>
  );
}

export function ConversationContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cn("flex flex-col gap-4 p-4", className)}>{children}</div>;
}

export function ConversationEmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex h-full min-h-56 flex-col items-center justify-center gap-2 px-6 text-center">
      <div className="rounded-full bg-[rgba(15,139,255,0.08)] p-3 text-sky-600">
        <ArrowDownIcon className="size-4" />
      </div>
      <div className="space-y-1">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500">{description}</p>
      </div>
    </div>
  );
}

export function ConversationScrollButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <Button
      variant="outline"
      size="icon"
      className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full"
      onClick={onClick}
      type="button"
    >
      <ArrowDownIcon className="size-4" />
    </Button>
  );
}
