import { RefreshCcwIcon, SparklesIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ManualToolPanel } from "@/components/manual-tool-panel";
import { SettingsForm } from "@/components/settings-form";
import { ToolTraceList } from "@/components/tool-trace-list";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BUDDY_MODEL_ID } from "@/lib/constants";
import { getActiveTabInfo, toggleOverlay } from "@/lib/page-client";
import {
  getBuddySettings,
  getTabSession,
  updateBuddySettings,
} from "@/lib/storage";
import type { ActiveTabInfo } from "@/lib/page-client";
import type { BuddySettings, TabSessionState } from "@/lib/types";
import "@/styles/globals.css";

function DevApp() {
  const [settings, setSettings] = useState<BuddySettings>({
    openAiApiKey: "",
    defaultModel: BUDDY_MODEL_ID,
    debugMode: true,
  });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTabInfo | null>(null);
  const [session, setSession] = useState<TabSessionState | null>(null);

  async function refreshBinding() {
    const tab = await getActiveTabInfo();
    setActiveTab(tab);
    setSession(await getTabSession(tab.id));
  }

  useEffect(() => {
    void (async () => {
      setSettings(await getBuddySettings());
      await refreshBinding();
    })();
  }, []);

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-6 px-6 py-8">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <SparklesIcon className="size-5 text-sky-700" />
            <h1 className="text-2xl font-semibold text-slate-900">Buddy Manual Mode</h1>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Same page tools, no LLM. Use this to debug snapshots and DOM interactions directly.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => void refreshBinding()}>
            <RefreshCcwIcon className="mr-2 size-4" />
            Bind active tab
          </Button>
          {activeTab ? (
            <Button variant="secondary" onClick={() => void toggleOverlay(activeTab.id)}>
              Open overlay
            </Button>
          ) : null}
        </div>
      </header>

      <Tabs defaultValue="manual" className="space-y-4">
        <TabsList>
          <TabsTrigger value="manual">Manual Tools</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="traces">Debug Traces</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6 xl:col-span-2">
            <div className="rounded-[30px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Bound tab</h2>
              <p className="mt-1 text-sm text-slate-500">
                If tool execution fails, click the extension action on the target tab once to grant
                `activeTab` access, then bind again here.
              </p>
              <div className="mt-4 rounded-[24px] bg-[rgba(15,23,42,0.04)] p-4 text-sm text-slate-700">
                {activeTab ? (
                  <>
                    <p className="font-medium">{activeTab.title || "Untitled tab"}</p>
                    <p className="mt-1 break-all text-xs text-slate-500">{activeTab.url}</p>
                    <p className="mt-2 text-xs text-slate-400">Tab ID: {activeTab.id}</p>
                  </>
                ) : (
                  "No active tab bound yet."
                )}
              </div>
            </div>
            {activeTab ? (
              <ManualToolPanel
                tabId={activeTab.id}
                session={session}
                onSessionChange={setSession}
              />
            ) : (
              <div className="rounded-[30px] border border-dashed border-[rgba(15,23,42,0.12)] p-5 text-sm text-slate-500">
                Bind an active tab first.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="settings">
          <div className="max-w-2xl">
            <SettingsForm
              settings={settings}
              onChange={setSettings}
              saving={saving}
              onSave={() => {
                void (async () => {
                  setSaving(true);
                  setSettings(await updateBuddySettings(settings));
                  setSaving(false);
                })();
              }}
            />
          </div>
        </TabsContent>

        <TabsContent value="traces">
          <ToolTraceList traces={session?.toolTraces ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Buddy manual mode root was not found.");
}

createRoot(rootElement).render(<DevApp />);
