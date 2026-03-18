import { useState, type JSX } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
}): JSX.Element {
  const [snapshotResult, setSnapshotResult] = useState<GetPageContextResult | null>(null);
  const [elementId, setElementId] = useState("");
  const [fillValue, setFillValue] = useState("");
  const [helperMessage, setHelperMessage] = useState("Click here to continue");
  const [lastResult, setLastResult] = useState<unknown>(null);

  const snapshotId = session?.latestSnapshot?.snapshotId ?? snapshotResult?.output?.snapshotId ?? null;

  async function syncSession() {
    const next = await getTabSession(tabId);
    onSessionChange?.(next);
  }

  async function exec(fn: () => Promise<unknown>) {
    try {
      setLastResult(await fn());
    } catch (err) {
      setLastResult({ ok: false, error: err instanceof Error ? err.message : "Unknown error" });
    }
    await syncSession();
  }

  return (
    <div className="space-y-5">
      <Section title="Page Context">
        <div className="flex items-center justify-between">
          {snapshotId ? (
            <code className="rounded bg-muted px-1.5 py-0.5 text-[10px]">{snapshotId.slice(0, 12)}...</code>
          ) : (
            <span className="text-xs text-muted-foreground">No snapshot</span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void exec(async () => {
              const r = await pageToolClient.getPageContext(tabId);
              setSnapshotResult(r);
              return r;
            })}
          >
            Capture
          </Button>
        </div>
      </Section>

      <Section title="Element ID">
        <Input
          value={elementId}
          onChange={(e) => setElementId(e.target.value)}
          placeholder="e25"
        />
      </Section>

      <Section title="Highlight">
        <div className="grid gap-1.5">
          <Label className="text-xs">Message</Label>
          <Input
            value={helperMessage}
            onChange={(e) => setHelperMessage(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => void exec(async () => {
            if (!snapshotId) return null;
            return pageToolClient.highlightElement(tabId, {
              snapshotId, elementId, message: helperMessage,
            });
          })}
        >
          Highlight element
        </Button>
      </Section>

      <Section title="Page Actions">
        <Button
          size="sm"
          className="w-full"
          onClick={() => void exec(async () => {
            if (!snapshotId) return null;
            return pageToolClient.clickElement(tabId, { snapshotId, elementId });
          })}
        >
          Click {elementId || "element"}
        </Button>
        <div className="grid gap-1.5">
          <Label className="text-xs">Fill value</Label>
          <Input
            value={fillValue}
            onChange={(e) => setFillValue(e.target.value)}
            placeholder="jane@example.com"
          />
        </div>
        <Button
          size="sm"
          className="w-full"
          onClick={() => void exec(async () => {
            if (!snapshotId) return null;
            return pageToolClient.fillFormField(tabId, { snapshotId, elementId, value: fillValue });
          })}
        >
          Fill {elementId || "field"}
        </Button>
      </Section>

      {snapshotResult?.output?.markdownLikeView ? (
        <Section title="Snapshot Preview">
          <div className="max-h-48 overflow-auto rounded-md border bg-muted/30 p-2">
            <pre className="whitespace-pre-wrap text-[11px] leading-5">{snapshotResult.output.markdownLikeView}</pre>
          </div>
        </Section>
      ) : null}

      {lastResult ? (
        <Section title="Last Result">
          <pre className="max-h-40 overflow-auto rounded-md bg-foreground/5 p-2 text-[11px]">
            {formatJson(lastResult)}
          </pre>
        </Section>
      ) : null}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}
