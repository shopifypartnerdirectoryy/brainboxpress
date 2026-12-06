export interface ChatSession {
  conversationId: string;
  visitorKey: string;
}

const STORAGE_KEY = "brainboxpress.chat.session";

export function saveChatSession(session: ChatSession) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent("brainboxpress:chat-session", { detail: session }));
}

export function readChatSession(): ChatSession | null {
  if (typeof window === "undefined") return null;
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<ChatSession> | null;
    return value?.conversationId && value.visitorKey ? { conversationId: value.conversationId, visitorKey: value.visitorKey } : null;
  } catch {
    return null;
  }
}

export function newVisitorKey() {
  return crypto.randomUUID();
}
