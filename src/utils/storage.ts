import type { ChatState } from '../types/chat'

const STORAGE_KEY = 'front6-chat-state'

export function loadChatState(): ChatState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return null
    }

    const parsed = JSON.parse(raw) as ChatState
    if (!parsed || !Array.isArray(parsed.chats)) {
      return null
    }

    return parsed
  } catch {
    return null
  }
}

export function saveChatState(state: ChatState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
  }
}
