import { Badge } from "@/components/ui/badge";
import { formatJson } from "@/lib/utils";
import type { ToolTrace } from "@/lib/types";

export function ToolTraceList({ traces }: { traces: ToolTrace[] }) {
  if (traces.length === 0) {
    return (
      <div className="rounded-[28px] border border-dashed border-[rgba(15,23,42,0.12)] p-5 text-sm text-slate-500">
        No tool traces yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {traces.map((trace) => (
        <div
          key={trace.id}
          className="rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-4 shadow-sm"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Badge>{trace.toolName}</Badge>
              <span className="text-xs text-slate-500">{trace.createdAt}</span>
            </div>
            <span className="text-xs text-slate-400">tab {trace.tabId}</span>
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <pre className="overflow-x-auto rounded-2xl bg-slate-950 p-3 text-xs text-slate-100">
              {formatJson(trace.input)}
            </pre>
            <pre className="overflow-x-auto rounded-2xl bg-[rgba(15,23,42,0.04)] p-3 text-xs text-slate-800">
              {formatJson(trace.result)}
            </pre>
          </div>
        </div>
      ))}
    </div>
  );
}
