import { useChat } from "@ai-sdk/react";
import { type UIMessage } from "ai";
import { BotIcon, BugIcon, Settings2Icon, XIcon } from "lucide-react";
import { startTransition, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
} from "@/components/ai-elements/conversation";
import { PromptForm } from "@/components/ai-elements/prompt-form";
import { PromptInput } from "@/components/ai-elements/prompt-input";
import { ChatMessage } from "@/components/chat-message";
import { ToolTraceList } from "@/components/tool-trace-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { createBuddyTransport } from "@/lib/agent";
import { BUDDY_MODEL_ID } from "@/lib/constants";
import { pageToolClient, toggleOverlay } from "@/lib/page-client";
import { getBuddySettings, getTabSession, saveTabMessages } from "@/lib/storage";
import type { BuddySettings, TabSessionState } from "@/lib/types";
import "@/styles/globals.css";

function useTabId() {
  const search = new URLSearchParams(window.location.search);
  const raw = search.get("tabId");
  return raw ? Number.parseInt(raw, 10) : null;
}

function OverlayApp({
  initialMessages,
  settings,
  session,
  tabId,
}: {
  initialMessages: UIMessage[];
  settings: BuddySettings;
  session: TabSessionState;
  tabId: number;
}) {
  const [draft, setDraft] = useState("");
  const [debugSession, setDebugSession] = useState(session);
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
    <div className="flex h-full flex-col rounded-[30px] border border-[rgba(255,255,255,0.5)] bg-[rgba(247,249,252,0.92)] shadow-[0_24px_80px_rgba(15,23,42,0.22)] backdrop-blur-xl">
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
            <p className="text-xs text-slate-500">
              Read the page, guide the user, and ask before acting.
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
            aria-label="Open Buddy manual mode"
          >
            <Settings2Icon className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              void toggleOverlay(tabId);
            }}
            type="button"
            aria-label="Close Buddy"
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      </header>

      <Tabs defaultValue="chat" className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3">
          <TabsList>
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="debug">Debug</TabsTrigger>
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
                      description="Buddy will inspect the visible DOM, label important elements, and ask your approval before clicking or typing."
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
                Add your OpenAI API key in Buddy Manual Mode before starting a chat.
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
      </Tabs>
    </div>
  );
}

function OverlayBootstrap() {
  const tabId = useTabId();
  const [state, setState] = useState<{
    ready: boolean;
    messages: UIMessage[];
    settings: BuddySettings | null;
    session: TabSessionState | null;
  }>({
    ready: false,
    messages: [],
    settings: null,
    session: null,
  });

  useEffect(() => {
    if (!tabId) {
      return;
    }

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

  if (!tabId || !state.ready || !state.settings || !state.session) {
    return <div className="flex h-full items-center justify-center text-sm">Loading Buddy…</div>;
  }

  return (
    <OverlayApp
      tabId={tabId}
      initialMessages={state.messages}
      settings={state.settings}
      session={state.session}
    />
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Buddy overlay root was not found.");
}

createRoot(rootElement).render(<OverlayBootstrap />);
