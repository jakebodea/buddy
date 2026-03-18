import type { UIMessage } from "ai";
import { BUDDY_MODEL_ID } from "@/lib/constants";
import type { BuddySettings, TabSessionState, ToolTrace } from "@/lib/types";

const SETTINGS_KEY = "buddy:settings";
const tabSessionKey = (tabId: number) => `buddy:tab:${tabId}`;

const DEFAULT_SETTINGS: BuddySettings = {
  openAiApiKey: "",
  defaultModel: BUDDY_MODEL_ID,
  debugMode: true,
};

function createEmptySession(tabId: number): TabSessionState {
  return {
    tabId,
    messages: [],
    latestSnapshot: null,
    pendingConfirmation: null,
    toolTraces: [],
  };
}

export async function getBuddySettings(): Promise<BuddySettings> {
  const stored = await chrome.storage.local.get(SETTINGS_KEY);
  return {
    ...DEFAULT_SETTINGS,
    ...(stored[SETTINGS_KEY] as Partial<BuddySettings> | undefined),
  };
}

export async function updateBuddySettings(
  patch: Partial<BuddySettings>,
): Promise<BuddySettings> {
  const next = {
    ...(await getBuddySettings()),
    ...patch,
  };
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

export async function getTabSession(tabId: number): Promise<TabSessionState> {
  const stored = await chrome.storage.local.get(tabSessionKey(tabId));
  return {
    ...createEmptySession(tabId),
    ...(stored[tabSessionKey(tabId)] as Partial<TabSessionState> | undefined),
  };
}

export async function updateTabSession(
  tabId: number,
  patch: Partial<TabSessionState>,
): Promise<TabSessionState> {
  const next = {
    ...(await getTabSession(tabId)),
    ...patch,
  };
  await chrome.storage.local.set({ [tabSessionKey(tabId)]: next });
  return next;
}

export async function saveTabMessages(
  tabId: number,
  messages: UIMessage[],
): Promise<TabSessionState> {
  return updateTabSession(tabId, { messages });
}

export async function appendToolTrace(
  tabId: number,
  trace: ToolTrace,
): Promise<TabSessionState> {
  const session = await getTabSession(tabId);
  const toolTraces = [trace, ...session.toolTraces].slice(0, 50);
  return updateTabSession(tabId, { toolTraces });
}

export async function clearTabSession(tabId: number): Promise<void> {
  await chrome.storage.local.remove(tabSessionKey(tabId));
}
