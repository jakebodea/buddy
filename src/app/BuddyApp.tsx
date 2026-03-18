import { useChat } from "@ai-sdk/react";
import { type UIMessage } from "ai";
import { BotIcon, BugIcon, MonitorSmartphoneIcon, XIcon } from "lucide-react";
import { startTransition, useEffect, useState } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
} from "@/components/ai-elements/conversation";
import { PromptForm } from "@/components/ai-elements/prompt-form";
import { PromptInput } from "@/components/ai-elements/prompt-input";
import { ChatMessage } from "@/components/chat-message";
import { ManualToolPanel } from "@/components/manual-tool-panel";
import { SettingsForm } from "@/components/settings-form";
import { ToolTraceList } from "@/components/tool-trace-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createBuddyTransport } from "@/lib/agent";
import { BUDDY_MODEL_ID } from "@/lib/constants";
import { getActiveTabInfo, getTabInfo, pageToolClient } from "@/lib/page-client";
import {
  getBuddySettings,
  getTabSession,
  saveTabMessages,
  updateBuddySettings,
} from "@/lib/storage";
import type { ActiveTabInfo } from "@/lib/page-client";
import type { BuddySettings, TabSessionState } from "@/lib/types";

type LoadedState = {
  ready: boolean;
  tabId: number | null;
  tabInfo: ActiveTabInfo | null;
  messages: UIMessage[];
  settings: BuddySettings | null;
  session: TabSessionState | null;
};

function LoadedBuddyApp({
  initialTabId,
  initialTabInfo,
  initialMessages,
  initialSettings,
  initialSession,
  onClose,
}: {
  initialTabId: number;
  initialTabInfo: ActiveTabInfo | null;
  initialMessages: UIMessage[];
  initialSettings: BuddySettings;
  initialSession: TabSessionState;
  onClose?: () => void;
}) {
  const [tabId, setTabId] = useState(initialTabId);
  const [tabInfo, setTabInfo] = useState<ActiveTabInfo | null>(initialTabInfo);
  const [settings, setSettings] = useState<BuddySettings>(initialSettings);
  const [session, setSession] = useState<TabSessionState>(initialSession);
  const [draft, setDraft] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);

  const transport = createBuddyTransport({
    apiKey: settings.openAiApiKey,
    modelId: settings.defaultModel || BUDDY_MODEL_ID,
    tabId,
  });

  const { messages, sendMessage, status, addToolApprovalResponse } = useChat({
    messages: initialMessages as UIMessage[],
    transport: transport as never,
  });

  useEffect(() => {
    startTransition(() => {
      void saveTabMessages(tabId, messages);
      void getTabSession(tabId).then((nextSession) => {
        setSession(nextSession);
      });
    });
  }, [messages, tabId]);

  async function handleSubmit() {
    if (!draft.trim() || !settings.openAiApiKey) {
      return;
    }

    const nextDraft = draft;
    setDraft("");
    await sendMessage({ text: nextDraft });
  }

  async function handleRefreshContext() {
    await pageToolClient.getPageContext(tabId);
    setSession(await getTabSession(tabId));
  }

  async function handleRebindToActiveTab() {
    const activeTab = await getActiveTabInfo();
    setTabId(activeTab.id);
    setTabInfo(activeTab);
    setSession(await getTabSession(activeTab.id));
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,183,93,0.22),transparent_25%),radial-gradient(circle_at_bottom_right,rgba(83,177,255,0.2),transparent_32%),linear-gradient(180deg,#f8f4ed_0%,#eef4f8_100%)] px-4 py-4">
      <div className="mx-auto flex h-[calc(100vh-2rem)] max-w-[1180px] flex-col rounded-[32px] border border-[rgba(255,255,255,0.6)] bg-[rgba(247,249,252,0.96)] shadow-[0_24px_80px_rgba(15,23,42,0.18)] backdrop-blur-xl">
        <header className="flex items-center justify-between gap-3 border-b border-[rgba(15,23,42,0.08)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-[20px] bg-[linear-gradient(135deg,#0f8bff,#16c6a5)] text-white">
              <BotIcon className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-semibold text-slate-900">Buddy</h1>
                <Badge>{settings.defaultModel || BUDDY_MODEL_ID}</Badge>
              </div>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <MonitorSmartphoneIcon className="size-3" />
                Target tab: {tabInfo?.title || tabId}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => void handleRebindToActiveTab()}>
              Rebind To Active Tab
            </Button>
            {onClose ? (
              <Button variant="ghost" size="icon" onClick={onClose} type="button" aria-label="Close Buddy window">
                <XIcon className="size-4" />
              </Button>
            ) : null}
          </div>
        </header>

        <Tabs defaultValue="chat" className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between px-5 py-3">
            <TabsList>
              <TabsTrigger value="chat">Chat</TabsTrigger>
              <TabsTrigger value="manual">Manual</TabsTrigger>
              <TabsTrigger value="debug">Debug</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <span className="text-xs text-slate-500">status: {status}</span>
          </div>

          <TabsContent value="chat" className="grid min-h-0 flex-1 gap-3 px-4 pb-4 xl:grid-cols-[1fr_340px]">
            <div className="flex min-h-0 flex-col">
              <div className="min-h-0 flex-1 rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
                <Conversation className="h-full">
                  <ScrollArea className="h-full">
                    <ConversationContent>
                      {messages.length === 0 ? (
                        <ConversationEmptyState
                          title="Start with the page you are on"
                          description="Buddy reads the rendered DOM, labels important elements, and asks before click or fill actions."
                        />
                      ) : (
                        messages.map((message) => (
                          <ChatMessage
                            key={message.id}
                            message={message}
                            onApprove={(approvalId) => {
                              void addToolApprovalResponse({ id: approvalId, approved: true });
                            }}
                            onDeny={(approvalId) => {
                              void addToolApprovalResponse({
                                id: approvalId,
                                approved: false,
                                reason: "User denied this action.",
                              });
                            }}
                          />
                        ))
                      )}
                    </ConversationContent>
                  </ScrollArea>
                </Conversation>
              </div>
              <PromptForm
                className="mt-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSubmit();
                }}
              >
                {!settings.openAiApiKey ? (
                  <div className="rounded-2xl bg-[rgba(255,173,96,0.14)] p-3 text-sm text-amber-800">
                    Add your OpenAI API key in the Settings tab before starting a chat.
                  </div>
                ) : null}
                <PromptInput
                  value={draft}
                  onChange={setDraft}
                  onSubmit={() => {
                    void handleSubmit();
                  }}
                  disabled={status !== "ready" && status !== "error"}
                />
              </PromptForm>
            </div>
            <div className="min-h-0 rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <ScrollArea className="h-full">
                <div className="space-y-4 p-4">
                  <div className="rounded-[24px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900">Quick Context</h2>
                        <p className="mt-1 text-xs text-slate-500">
                          Snapshot: {session.latestSnapshot?.snapshotId ?? "none"}
                        </p>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => void handleRefreshContext()}>
                        Refresh Context
                      </Button>
                    </div>
                  </div>
                  <ToolTraceList traces={session.toolTraces.slice(0, 8)} />
                </div>
              </ScrollArea>
            </div>
          </TabsContent>

          <TabsContent value="manual" className="min-h-0 flex-1 px-4 pb-4">
            <ScrollArea className="h-full rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <div className="p-4">
                <ManualToolPanel
                  tabId={tabId}
                  session={session}
                  onSessionChange={setSession}
                />
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="debug" className="min-h-0 flex-1 px-4 pb-4">
            <ScrollArea className="h-full rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <div className="space-y-4 p-4">
                <div className="flex items-center justify-between gap-3 rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <BugIcon className="size-4 text-slate-600" />
                      <h2 className="text-sm font-semibold text-slate-900">Latest snapshot</h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {session.latestSnapshot
                        ? `${session.latestSnapshot.title} · ${session.latestSnapshot.snapshotId}`
                        : "No page context captured yet."}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void handleRefreshContext()}>
                    Refresh Context
                  </Button>
                </div>
                <ToolTraceList traces={session.toolTraces} />
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="settings" className="min-h-0 flex-1 px-4 pb-4">
            <ScrollArea className="h-full rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <div className="max-w-2xl p-4">
                <SettingsForm
                  settings={settings}
                  onChange={setSettings}
                  saving={savingSettings}
                  onSave={() => {
                    void (async () => {
                      setSavingSettings(true);
                      const next = await updateBuddySettings(settings);
                      setSettings(next);
                      setSavingSettings(false);
                    })();
                  }}
                />
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

export function BuddyApp({
  initialTabId,
  onClose,
}: {
  initialTabId: number | null;
  onClose?: () => void;
}) {
  const [state, setState] = useState<LoadedState>({
    ready: false,
    tabId: null,
    tabInfo: null,
    messages: [],
    settings: null,
    session: null,
  });

  useEffect(() => {
    void (async () => {
      const tabInfo = initialTabId
        ? await getTabInfo(initialTabId)
        : await getActiveTabInfo();
      const tabId = initialTabId ?? tabInfo.id;
      const [settings, session] = await Promise.all([
        getBuddySettings(),
        getTabSession(tabId),
      ]);

      setState({
        ready: true,
        tabId,
        tabInfo,
        messages: session.messages,
        settings,
        session,
      });
    })();
  }, [initialTabId]);

  if (!state.ready || !state.tabId || !state.settings || !state.session) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-700">
        Loading Buddy...
      </div>
    );
  }

  return (
    <LoadedBuddyApp
      initialTabId={state.tabId}
      initialTabInfo={state.tabInfo}
      initialMessages={state.messages}
      initialSettings={state.settings}
      initialSession={state.session}
      onClose={onClose}
    />
  );
}
