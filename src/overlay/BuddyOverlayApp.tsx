import { useChat } from "@ai-sdk/react";
import { type UIMessage } from "ai";
import { BotIcon, BugIcon, GripIcon, Settings2Icon, XIcon } from "lucide-react";
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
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
import { pageToolClient } from "@/lib/page-client";
import {
  getBuddySettings,
  getTabSession,
  saveTabMessages,
  updateBuddySettings,
} from "@/lib/storage";
import type { BuddySettings, TabSessionState } from "@/lib/types";

type LoadedState = {
  ready: boolean;
  messages: UIMessage[];
  settings: BuddySettings | null;
  session: TabSessionState | null;
};

function DraggableWindow({
  children,
}: {
  children: React.ReactNode;
}) {
  const [position, setPosition] = useState({ x: 24, y: 24 });
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const handlePointerMove = useEffectEvent((event: PointerEvent) => {
    if (!dragRef.current || !frameRef.current) {
      return;
    }

    const width = frameRef.current.offsetWidth;
    const height = frameRef.current.offsetHeight;
    const nextX = Math.min(
      Math.max(12, event.clientX - dragRef.current.offsetX),
      window.innerWidth - width - 12,
    );
    const nextY = Math.min(
      Math.max(12, event.clientY - dragRef.current.offsetY),
      window.innerHeight - height - 12,
    );

    setPosition({ x: nextX, y: nextY });
  });

  const handlePointerUp = useEffectEvent(() => {
    dragRef.current = null;
  });

  useEffect(() => {
    const move = (event: PointerEvent) => handlePointerMove(event);
    const up = () => handlePointerUp();
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [handlePointerMove, handlePointerUp]);

  return (
    <div
      ref={frameRef}
      className="pointer-events-auto fixed w-[min(440px,calc(100vw-24px))] max-w-[440px]"
      style={{ left: position.x, top: position.y, zIndex: 2147483646 }}
    >
      <div
        className="absolute inset-x-0 top-0 h-12 cursor-grab active:cursor-grabbing"
        onPointerDown={(event) => {
          if (!frameRef.current) {
            return;
          }

          const rect = frameRef.current.getBoundingClientRect();
          dragRef.current = {
            pointerId: event.pointerId,
            offsetX: event.clientX - rect.left,
            offsetY: event.clientY - rect.top,
          };
        }}
      />
      {children}
    </div>
  );
}

function OverlayShell({
  initialMessages,
  initialSettings,
  initialSession,
  tabId,
  onClose,
}: {
  initialMessages: UIMessage[];
  initialSettings: BuddySettings;
  initialSession: TabSessionState;
  tabId: number;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [settings, setSettings] = useState(initialSettings);
  const [savingSettings, setSavingSettings] = useState(false);
  const [debugSession, setDebugSession] = useState(initialSession);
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
        setDebugSession(nextSession);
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
    setDebugSession(await getTabSession(tabId));
  }

  return (
    <DraggableWindow>
      <div className="flex h-[min(760px,calc(100vh-24px))] min-h-[560px] flex-col rounded-[30px] border border-[rgba(255,255,255,0.6)] bg-[rgba(247,249,252,0.96)] shadow-[0_24px_80px_rgba(15,23,42,0.22)] backdrop-blur-xl">
        <header className="flex items-center justify-between gap-3 border-b border-[rgba(15,23,42,0.08)] px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-[20px] bg-[linear-gradient(135deg,#0f8bff,#16c6a5)] text-white">
              <BotIcon className="size-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-semibold text-slate-900">Buddy</h1>
                <Badge>{settings.defaultModel || BUDDY_MODEL_ID}</Badge>
              </div>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <GripIcon className="size-3" />
                Drag the header to reposition Buddy.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                void chrome.runtime.openOptionsPage();
              }}
              type="button"
              aria-label="Open Buddy options page"
            >
              <Settings2Icon className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onClose} type="button" aria-label="Close Buddy">
              <XIcon className="size-4" />
            </Button>
          </div>
        </header>

        <Tabs defaultValue="chat" className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between px-4 py-3">
            <TabsList>
              <TabsTrigger value="chat">Chat</TabsTrigger>
              <TabsTrigger value="manual">Manual</TabsTrigger>
              <TabsTrigger value="debug">Debug</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <span className="text-xs text-slate-500">status: {status}</span>
          </div>

          <TabsContent value="chat" className="flex min-h-0 flex-1 flex-col px-3 pb-3">
            <div className="min-h-0 flex-1 rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <Conversation className="h-full">
                <ScrollArea className="h-full">
                  <ConversationContent>
                    {messages.length === 0 ? (
                      <ConversationEmptyState
                        title="Start with the page you are on"
                        description="Buddy reads the rendered DOM, labels important elements, and asks before acting."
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
          </TabsContent>

          <TabsContent value="manual" className="min-h-0 flex-1 px-3 pb-3">
            <ScrollArea className="h-full rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <div className="p-4">
                <ManualToolPanel
                  tabId={tabId}
                  session={debugSession}
                  compact
                  onSessionChange={setDebugSession}
                />
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="debug" className="min-h-0 flex-1 px-3 pb-3">
            <ScrollArea className="h-full rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
              <div className="space-y-4 p-4">
                <div className="flex items-center justify-between gap-3 rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/90 p-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <BugIcon className="size-4 text-slate-600" />
                      <h2 className="text-sm font-semibold text-slate-900">Latest snapshot</h2>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {debugSession.latestSnapshot
                        ? `${debugSession.latestSnapshot.title} · ${debugSession.latestSnapshot.snapshotId}`
                        : "No page context captured yet."}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => void handleRefreshContext()}>
                    Refresh context
                  </Button>
                </div>
                <ToolTraceList traces={debugSession.toolTraces} />
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="settings" className="min-h-0 flex-1 px-3 pb-3">
            <ScrollArea className="h-full rounded-[28px] border border-[rgba(15,23,42,0.08)] bg-white/70">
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
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </DraggableWindow>
  );
}

export function BuddyOverlayApp({
  tabId,
  onClose,
}: {
  tabId: number;
  onClose: () => void;
}) {
  const [state, setState] = useState<LoadedState>({
    ready: false,
    messages: [],
    settings: null,
    session: null,
  });

  useEffect(() => {
    void (async () => {
      const [settings, session] = await Promise.all([
        getBuddySettings(),
        getTabSession(tabId),
      ]);

      setState({
        ready: true,
        messages: session.messages,
        settings,
        session,
      });
    })();
  }, [tabId]);

  if (!state.ready || !state.settings || !state.session) {
    return (
      <DraggableWindow>
        <div className="rounded-[30px] bg-white/95 px-6 py-5 text-sm text-slate-700 shadow-[0_24px_80px_rgba(15,23,42,0.22)]">
          Loading Buddy...
        </div>
      </DraggableWindow>
    );
  }

  return (
    <OverlayShell
      tabId={tabId}
      initialMessages={state.messages}
      initialSettings={state.settings}
      initialSession={state.session}
      onClose={onClose}
    />
  );
}
