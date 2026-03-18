import { useChat } from "@ai-sdk/react";
import { type UIMessage } from "ai";
import {
  BotIcon,
  BugIcon,
  SquarePenIcon,
  RefreshCcwIcon,
  SettingsIcon,
  SparklesIcon,
  WrenchIcon,
} from "lucide-react";
import { startTransition, useEffect, useRef, useState } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input";
import { ChatMessage } from "@/components/chat-message";
import { ManualToolPanel } from "@/components/manual-tool-panel";
import { SettingsForm } from "@/components/settings-form";
import { ToolTraceList } from "@/components/tool-trace-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

function safeHostname(url: string | undefined) {
  if (!url) return "Unknown page";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function LoadedBuddyApp({
  initialTabId,
  initialTabInfo,
  initialMessages,
  initialSettings,
  initialSession,
}: {
  initialTabId: number;
  initialTabInfo: ActiveTabInfo | null;
  initialMessages: UIMessage[];
  initialSettings: BuddySettings;
  initialSession: TabSessionState;
}) {
  const [tabId, setTabId] = useState(initialTabId);
  const [tabInfo, setTabInfo] = useState<ActiveTabInfo | null>(initialTabInfo);
  const [settings, setSettings] = useState<BuddySettings>(initialSettings);
  const [session, setSession] = useState<TabSessionState>(initialSession);
  const [savingSettings, setSavingSettings] = useState(false);
  const [activeSheet, setActiveSheet] = useState<"settings" | "debug" | "manual" | null>(null);

  const transport = createBuddyTransport({
    apiKey: settings.openAiApiKey,
    modelId: settings.defaultModel || BUDDY_MODEL_ID,
    tabId,
  });

  const { messages, setMessages, sendMessage, status, addToolApprovalResponse } = useChat({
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

  async function handleSubmit(text: string) {
    if (!text.trim() || !settings.openAiApiKey) return;
    await sendMessage({ text });
  }

  async function handleRebindToActiveTab() {
    const activeTab = await getActiveTabInfo();
    setTabId(activeTab.id);
    setTabInfo(activeTab);
    setSession(await getTabSession(activeTab.id));
  }

  const chatStatus = status === "ready" || status === "error" ? status : ("streaming" as const);
  const isReady = status === "ready" || status === "error";

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-full flex-col">
        {/* ── Header ── */}
        <header className="flex shrink-0 items-center gap-3 border-b px-4 py-2.5">
          <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <BotIcon className="size-3.5" />
          </div>
          <div className="mr-auto flex items-center gap-2">
            <h1 className="text-sm font-semibold">Buddy</h1>
            <Badge variant="secondary" className="text-[10px] font-normal">
              {safeHostname(tabInfo?.url)}
            </Badge>
          </div>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={() => { setMessages([]); void saveTabMessages(tabId, []); }}>
                <SquarePenIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>New conversation</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={() => void handleRebindToActiveTab()}>
                <RefreshCcwIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Rebind to active tab</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={() => setActiveSheet("manual")}>
                <WrenchIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Manual tools</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={() => setActiveSheet("debug")}>
                <BugIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Debug traces</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" onClick={() => setActiveSheet("settings")}>
                <SettingsIcon className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Settings</TooltipContent>
          </Tooltip>

          {/* Sheets (rendered outside header buttons to avoid nesting conflicts) */}
          <Sheet open={activeSheet === "manual"} onOpenChange={(open) => setActiveSheet(open ? "manual" : null)}>
            <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Manual Tools</SheetTitle>
                <SheetDescription>Execute tools directly without the AI agent.</SheetDescription>
              </SheetHeader>
              <div className="p-4">
                <ManualToolPanel tabId={tabId} session={session} onSessionChange={setSession} compact />
              </div>
            </SheetContent>
          </Sheet>

          <Sheet open={activeSheet === "debug"} onOpenChange={(open) => setActiveSheet(open ? "debug" : null)}>
            <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Debug Traces</SheetTitle>
                <SheetDescription>
                  {session.latestSnapshot
                    ? `Snapshot: ${session.latestSnapshot.snapshotId.slice(0, 8)}...`
                    : "No snapshot captured yet."}
                </SheetDescription>
              </SheetHeader>
              <div className="p-4">
                <ToolTraceList traces={session.toolTraces} />
              </div>
            </SheetContent>
          </Sheet>

          <Sheet open={activeSheet === "settings"} onOpenChange={(open) => setActiveSheet(open ? "settings" : null)}>
            <SheetContent side="right" className="w-full sm:max-w-sm overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Settings</SheetTitle>
                <SheetDescription>Configure your API key and model preferences.</SheetDescription>
              </SheetHeader>
              <div className="p-4">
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
            </SheetContent>
          </Sheet>
        </header>

        {/* ── API Key Warning ── */}
        {!settings.openAiApiKey && (
          <div className="flex items-center gap-2 border-b bg-amber-50 px-4 py-2 text-xs text-amber-800">
            <SparklesIcon className="size-3.5 shrink-0" />
            <span>Add your OpenAI API key in <button className="underline font-medium" onClick={() => setActiveSheet("settings")} type="button">Settings</button> to start chatting.</span>
          </div>
        )}

        {/* ── Chat Area ── */}
        <Conversation className="min-h-0 flex-1">
          <ConversationContent className="gap-6 px-4 py-6">
            {messages.length === 0 ? (
              <ConversationEmptyState
                icon={<BotIcon className="size-5" />}
                title="What can I help with?"
                description="I can read this page, highlight elements, click buttons, and fill forms — all with your approval."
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
          <ConversationScrollButton />
        </Conversation>

        {/* ── Input Area ── */}
        <div className="shrink-0 border-t bg-background px-3 py-3">
          <PromptInput
            onSubmit={({ text }) => {
              void handleSubmit(text);
            }}
          >
            <PromptInputTextarea
              placeholder="Ask Buddy about this page..."
              disabled={!isReady}
              className="min-h-10 max-h-32"
            />
            <PromptInputFooter>
              <PromptInputTools>
                <span className="text-[11px] text-muted-foreground">
                  Actions require approval
                </span>
              </PromptInputTools>
              <PromptInputSubmit status={chatStatus} />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </div>
    </TooltipProvider>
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
      <div className="flex h-full items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <div className="size-4 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
          Loading...
        </div>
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
    />
  );
}
