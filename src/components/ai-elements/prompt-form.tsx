import { cn } from "@/lib/utils";

export function PromptForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  return (
    <form
      className={cn(
        "rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-3 shadow-[0_18px_60px_rgba(15,23,42,0.14)] backdrop-blur",
        className,
      )}
      {...props}
    />
  );
}
