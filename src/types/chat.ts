export type MessageRole = 'system' | 'user' | 'assistant'

export interface Message {
  id: string
  role: MessageRole
  content: string
  createdAt: string
}

export interface Chat {
  id: string
  title: string
  messages: Message[]
  createdAt: string
  updatedAt: string
}

export interface ChatState {
  chats: Chat[]
  activeChatId: string | null
  loading: boolean
  error: string | null
  searchQuery: string
}

export type ChatAction =
  | { type: 'HYDRATE'; payload: ChatState }
  | { type: 'CREATE_CHAT'; payload: { id: string; title: string } }
  | { type: 'SET_ACTIVE_CHAT'; payload: { id: string | null } }
  | { type: 'DELETE_CHAT'; payload: { id: string } }
  | { type: 'RENAME_CHAT'; payload: { id: string; title: string } }
  | { type: 'ADD_MESSAGE'; payload: { chatId: string; message: Message } }
  | {
      type: 'UPDATE_ASSISTANT_MESSAGE'
      payload: { chatId: string; messageId: string; content: string }
    }
  | { type: 'SET_LOADING'; payload: { value: boolean } }
  | { type: 'SET_ERROR'; payload: { value: string | null } }
  | { type: 'SET_SEARCH_QUERY'; payload: { value: string } }
