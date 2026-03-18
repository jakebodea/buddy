import { cn } from "@/lib/utils";

export function Badge({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full bg-[rgba(15,139,255,0.08)] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-700",
        className,
      )}
    >
      {children}
    </span>
  );
}
