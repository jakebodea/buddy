import { CrosshairIcon, EyeIcon, MousePointerClickIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { pageToolClient } from "@/lib/page-client";
import { getTabSession } from "@/lib/storage";
import { formatJson } from "@/lib/utils";
import type { GetPageContextResult, TabSessionState } from "@/lib/types";

export function ManualToolPanel({
  tabId,
  session,
  compact = false,
  onSessionChange,
}: {
  tabId: number;
  session: TabSessionState | null;
  compact?: boolean;
  onSessionChange?: (session: TabSessionState) => void;
}) {
  const [snapshotResult, setSnapshotResult] = useState<GetPageContextResult | null>(null);
  const [elementId, setElementId] = useState("");
  const [fillValue, setFillValue] = useState("");
  const [helperMessage, setHelperMessage] = useState("Click here to continue");
  const [lastResult, setLastResult] = useState<unknown>(null);
  const currentSnapshot = session?.latestSnapshot ?? snapshotResult?.output ?? null;

  async function syncSession() {
    const nextSession = await getTabSession(tabId);
    onSessionChange?.(nextSession);
    return nextSession;
  }

  async function runTool<T>(runner: () => Promise<T>) {
    try {
      const result = await runner();
      setLastResult(result);
      await syncSession();
      return result;
    } catch (error) {
      const failure = {
        ok: false,
        error: error instanceof Error ? error.message : "Unknown Buddy tool error.",
      };
      setLastResult(failure);
      await syncSession();
      return failure as T;
    }
  }

  const cardClassName = compact
    ? "rounded-[24px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-4 shadow-sm"
    : "rounded-[30px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-5 shadow-sm";

  return (
    <div className="space-y-4">
      <div className={cardClassName}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Manual Tools</h3>
            <p className="mt-1 text-sm text-slate-500">
              Same tool path as the AI agent, but invoked directly.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              void runTool(async () => {
                const result = await pageToolClient.getPageContext(tabId);
                setSnapshotResult(result);
                return result;
              })
            }
          >
            <EyeIcon className="mr-2 size-4" />
            Get Page Context
          </Button>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Latest snapshot: {currentSnapshot?.snapshotId ?? "none"}
        </p>
      </div>

      <div className={cardClassName}>
        <div className="flex items-center gap-2">
          <CrosshairIcon className="size-4 text-sky-700" />
          <h3 className="text-sm font-semibold text-slate-900">Highlight Element</h3>
        </div>
        <div className="mt-3 grid gap-2">
          <Label htmlFor="manual-element-id">Element ID</Label>
          <Input
            id="manual-element-id"
            value={elementId}
            onChange={(event) => setElementId(event.target.value)}
            placeholder="e25"
          />
        </div>
        <div className="mt-3 grid gap-2">
          <Label htmlFor="manual-helper-message">Helper message</Label>
          <Input
            id="manual-helper-message"
            value={helperMessage}
            onChange={(event) => setHelperMessage(event.target.value)}
          />
        </div>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() =>
            void runTool(async () => {
              if (!currentSnapshot) return null;
              return pageToolClient.highlightElement(tabId, {
                snapshotId: currentSnapshot.snapshotId,
                elementId,
                message: helperMessage,
              });
            })
          }
        >
          Highlight
        </Button>
      </div>

      <div className={cardClassName}>
        <div className="flex items-center gap-2">
          <MousePointerClickIcon className="size-4 text-sky-700" />
          <h3 className="text-sm font-semibold text-slate-900">Click Element</h3>
        </div>
        <Button
          className="mt-4"
          onClick={() =>
            void runTool(async () => {
              if (!currentSnapshot) return null;
              return pageToolClient.clickElement(tabId, {
                snapshotId: currentSnapshot.snapshotId,
                elementId,
              });
            })
          }
        >
          Click {elementId || "element"}
        </Button>
      </div>

      <div className={cardClassName}>
        <h3 className="text-sm font-semibold text-slate-900">Fill Form Field</h3>
        <div className="mt-3 grid gap-2">
          <Label htmlFor="manual-fill-value">Value</Label>
          <Input
            id="manual-fill-value"
            value={fillValue}
            onChange={(event) => setFillValue(event.target.value)}
            placeholder="jane@example.com"
          />
        </div>
        <Button
          className="mt-4"
          onClick={() =>
            void runTool(async () => {
              if (!currentSnapshot) return null;
              return pageToolClient.fillFormField(tabId, {
                snapshotId: currentSnapshot.snapshotId,
                elementId,
                value: fillValue,
              });
            })
          }
        >
          Fill {elementId || "field"}
        </Button>
      </div>

      <div className={cardClassName}>
        <h3 className="text-sm font-semibold text-slate-900">Snapshot Viewer</h3>
        <ScrollArea className={compact ? "mt-3 h-48 rounded-[20px] bg-[rgba(15,23,42,0.04)] p-3" : "mt-4 h-[320px] rounded-[24px] bg-[rgba(15,23,42,0.04)] p-4"}>
          <pre className="whitespace-pre-wrap text-sm leading-6 text-slate-800">
            {snapshotResult?.output?.markdownLikeView || "No snapshot captured yet."}
          </pre>
        </ScrollArea>
      </div>

      <div className={cardClassName}>
        <h3 className="text-sm font-semibold text-slate-900">Raw Result</h3>
        <pre className="mt-3 overflow-x-auto rounded-[20px] bg-slate-950 p-3 text-xs text-slate-100">
          {formatJson(lastResult)}
        </pre>
      </div>
    </div>
  );
}
