import { createContext, useContext } from 'react'
import type { Chat, ChatState } from '../../types/chat'

export interface ChatContextValue {
  state: ChatState
  activeChat: Chat | null
  filteredChats: Chat[]
  createChat: () => string
  setActiveChat: (id: string | null) => void
  deleteChat: (id: string) => void
  renameChat: (id: string, title: string) => void
  setSearchQuery: (value: string) => void
  sendMessage: (text: string) => Promise<void>
}

export const ChatContext = createContext<ChatContextValue | null>(null)

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext)
  if (!context) {
    throw new Error('useChat must be used within ChatProvider')
  }
  return context
}
