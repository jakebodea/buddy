import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { formatJson } from "@/lib/utils";
import { ChevronDownIcon } from "lucide-react";
import type { ToolTrace } from "@/lib/types";

export function ToolTraceList({ traces }: { traces: ToolTrace[] }) {
  if (traces.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        No tool traces yet.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {traces.map((trace) => (
        <Collapsible key={trace.id}>
          <CollapsibleTrigger className="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-xs hover:bg-muted/50">
            <Badge variant="secondary" className="text-[10px]">
              {trace.toolName}
            </Badge>
            <span className="flex-1 truncate text-muted-foreground">
              {new Date(trace.createdAt).toLocaleTimeString()}
            </span>
            <ChevronDownIcon className="size-3 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-1 space-y-1 px-1">
            <pre className="overflow-x-auto rounded-md bg-foreground/5 p-2 text-[10px] leading-4 text-foreground">
              {formatJson(trace.input)}
            </pre>
            <pre className="overflow-x-auto rounded-md bg-foreground/5 p-2 text-[10px] leading-4 text-foreground">
              {formatJson(trace.result)}
            </pre>
          </CollapsibleContent>
        </Collapsible>
      ))}
    </div>
  );
}
