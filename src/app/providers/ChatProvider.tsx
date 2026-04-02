import {
  type PropsWithChildren,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from 'react'
import { requestGigaChatCompletion } from '../../api/gigachat'
import { loadChatState, saveChatState } from '../../utils/storage'
import type { Chat, ChatAction, ChatState, Message } from '../../types/chat'
import { ChatContext, type ChatContextValue } from './ChatContext'

const initialState: ChatState = {
  chats: [],
  activeChatId: null,
  loading: false,
  error: null,
  searchQuery: '',
}

function nowIso(): string {
  return new Date().toISOString()
}

function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function getFallbackTitle(index: number): string {
  return `Диалог ${index}`
}

function createTitleFromFirstMessage(text: string, fallback: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ')
  if (trimmed.length < 3) {
    return fallback
  }
  return trimmed.length > 40 ? `${trimmed.slice(0, 40)}...` : trimmed
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'HYDRATE':
      return action.payload
    case 'CREATE_CHAT': {
      const createdAt = nowIso()
      const chat: Chat = {
        id: action.payload.id,
        title: action.payload.title,
        messages: [],
        createdAt,
        updatedAt: createdAt,
      }
      return {
        ...state,
        chats: [chat, ...state.chats],
        activeChatId: chat.id,
      }
    }
    case 'SET_ACTIVE_CHAT':
      return {
        ...state,
        activeChatId: action.payload.id,
      }
    case 'DELETE_CHAT': {
      const chats = state.chats.filter((chat) => chat.id !== action.payload.id)
      const activeChatId =
        state.activeChatId === action.payload.id ? (chats[0]?.id ?? null) : state.activeChatId
      return {
        ...state,
        chats,
        activeChatId,
      }
    }
    case 'RENAME_CHAT':
      return {
        ...state,
        chats: state.chats.map((chat) =>
          chat.id === action.payload.id ? { ...chat, title: action.payload.title, updatedAt: nowIso() } : chat,
        ),
      }
    case 'ADD_MESSAGE':
      return {
        ...state,
        chats: state.chats.map((chat) =>
          chat.id === action.payload.chatId
            ? { ...chat, messages: [...chat.messages, action.payload.message], updatedAt: nowIso() }
            : chat,
        ),
      }
    case 'UPDATE_ASSISTANT_MESSAGE':
      return {
        ...state,
        chats: state.chats.map((chat) => {
          if (chat.id !== action.payload.chatId) {
            return chat
          }
          return {
            ...chat,
            updatedAt: nowIso(),
            messages: chat.messages.map((message) =>
              message.id === action.payload.messageId
                ? { ...message, content: action.payload.content }
                : message,
            ),
          }
        }),
      }
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload.value,
      }
    case 'SET_ERROR':
      return {
        ...state,
        error: action.payload.value,
      }
    case 'SET_SEARCH_QUERY':
      return {
        ...state,
        searchQuery: action.payload.value,
      }
    default:
      return state
  }
}

export function ChatProvider({ children }: PropsWithChildren) {
  const hydrated = loadChatState()
  const [state, dispatch] = useReducer(chatReducer, hydrated ?? initialState)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
    saveChatState(state)
  }, [state])

  const activeChat = useMemo(
    () => state.chats.find((chat) => chat.id === state.activeChatId) ?? null,
    [state.activeChatId, state.chats],
  )

  const filteredChats = useMemo(() => {
    const query = state.searchQuery.trim().toLowerCase()
    if (!query) {
      return state.chats
    }

    return state.chats.filter((chat) => {
      const titleMatch = chat.title.toLowerCase().includes(query)
      const lastMessage = chat.messages[chat.messages.length - 1]?.content.toLowerCase() ?? ''
      return titleMatch || lastMessage.includes(query)
    })
  }, [state.chats, state.searchQuery])

  const createChat = (): string => {
    const chatId = createId('chat')
    dispatch({
      type: 'CREATE_CHAT',
      payload: { id: chatId, title: getFallbackTitle(stateRef.current.chats.length + 1) },
    })
    return chatId
  }

  const setActiveChat = (id: string | null): void => {
    dispatch({ type: 'SET_ACTIVE_CHAT', payload: { id } })
  }

  const deleteChat = (id: string): void => {
    dispatch({ type: 'DELETE_CHAT', payload: { id } })
  }

  const renameChat = (id: string, title: string): void => {
    const nextTitle = title.trim()
    if (!nextTitle) {
      return
    }
    dispatch({ type: 'RENAME_CHAT', payload: { id, title: nextTitle } })
  }

  const setSearchQuery = (value: string): void => {
    dispatch({ type: 'SET_SEARCH_QUERY', payload: { value } })
  }

  const sendMessage = async (text: string): Promise<void> => {
    const normalizedText = text.trim()
    if (!normalizedText) {
      return
    }

    let chatId = stateRef.current.activeChatId
    const currentChats = stateRef.current.chats

    if (!chatId) {
      chatId = createId('chat')
      dispatch({
        type: 'CREATE_CHAT',
        payload: { id: chatId, title: getFallbackTitle(currentChats.length + 1) },
      })
    }

    if (!chatId) {
      return
    }

    const userMessage: Message = {
      id: createId('message'),
      role: 'user',
      content: normalizedText,
      createdAt: nowIso(),
    }

    const assistantMessage: Message = {
      id: createId('message'),
      role: 'assistant',
      content: '',
      createdAt: nowIso(),
    }

    const chatBeforeUpdate = stateRef.current.chats.find((chat) => chat.id === chatId)
    const existingMessages = chatBeforeUpdate?.messages ?? []

    if (existingMessages.length === 0) {
      dispatch({
        type: 'RENAME_CHAT',
        payload: {
          id: chatId,
          title: createTitleFromFirstMessage(normalizedText, getFallbackTitle(currentChats.length + 1)),
        },
      })
    }

    dispatch({ type: 'SET_ERROR', payload: { value: null } })
    dispatch({ type: 'SET_LOADING', payload: { value: true } })
    dispatch({ type: 'ADD_MESSAGE', payload: { chatId, message: userMessage } })
    dispatch({ type: 'ADD_MESSAGE', payload: { chatId, message: assistantMessage } })

    try {
      const systemPrompt =
        (import.meta.env.VITE_GIGACHAT_SYSTEM_PROMPT as string | undefined) ??
        'Ты полезный AI-ассистент.'

      const apiMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...existingMessages.map((message) => ({ role: message.role, content: message.content })),
        { role: userMessage.role, content: userMessage.content },
      ]

      await requestGigaChatCompletion({
        messages: apiMessages,
        onChunk: (value) => {
          dispatch({
            type: 'UPDATE_ASSISTANT_MESSAGE',
            payload: {
              chatId,
              messageId: assistantMessage.id,
              content: value,
            },
          })
        },
      })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось получить ответ от GigaChat.'
      dispatch({ type: 'SET_ERROR', payload: { value: message } })
      dispatch({
        type: 'UPDATE_ASSISTANT_MESSAGE',
        payload: {
          chatId,
          messageId: assistantMessage.id,
          content: 'Ошибка запроса к GigaChat. Проверьте токен и параметры .env.',
        },
      })
    } finally {
      dispatch({ type: 'SET_LOADING', payload: { value: false } })
    }
  }

  const value = useMemo<ChatContextValue>(
    () => ({
      state,
      activeChat,
      filteredChats,
      createChat,
      setActiveChat,
      deleteChat,
      renameChat,
      setSearchQuery,
      sendMessage,
    }),
    [activeChat, filteredChats, state],
  )

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
}
