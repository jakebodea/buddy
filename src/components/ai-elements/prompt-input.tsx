import { SendHorizontalIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function PromptInput({
  value,
  onChange,
  disabled,
  onSubmit,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Ask Buddy what to do on this page..."
        className="min-h-24 resize-none border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
        disabled={disabled}
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          Clicks and form fills still require your approval.
        </p>
        <Button
          type="button"
          size="icon"
          onClick={onSubmit}
          disabled={disabled || !value.trim()}
          aria-label="Send message"
        >
          <SendHorizontalIcon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
