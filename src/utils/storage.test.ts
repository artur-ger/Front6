import { describe, expect, it, beforeEach } from 'vitest'
import { loadChatState, saveChatState } from './storage'
import type { ChatState } from '../types/chat'

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('returns null for malformed json', () => {
    localStorage.setItem('front6-chat-state', '{broken-json')
    expect(loadChatState()).toBeNull()
  })

  it('saves and loads valid state', () => {
    const state: ChatState = {
      chats: [],
      activeChatId: null,
      loading: false,
      error: null,
      searchQuery: '',
    }

    saveChatState(state)
    expect(loadChatState()).toEqual(state)
  })
})
