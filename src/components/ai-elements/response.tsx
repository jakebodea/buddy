import { cn } from "@/lib/utils";

export function Response({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "space-y-2 whitespace-pre-wrap text-sm leading-6 text-inherit",
        className,
      )}
    >
      {children}
    </div>
  );
}
