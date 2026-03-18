import type { RuntimeEnvelope, RuntimeResponse } from "@/lib/types";

export async function sendRuntimeMessage<TPayload = unknown>(
  message: RuntimeEnvelope,
): Promise<TPayload> {
  const response = (await chrome.runtime.sendMessage(message)) as RuntimeResponse;

  if (!response.ok) {
    throw new Error(response.error);
  }

  return response.payload as TPayload;
}
