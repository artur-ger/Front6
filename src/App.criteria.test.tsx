import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./api/gigachat', () => ({
  requestGigaChatCompletion: vi.fn(async ({ onChunk }: { onChunk: (value: string) => void }) => {
    onChunk('mock-assistant-answer')
    return 'mock-assistant-answer'
  }),
}))

function seedChatsState() {
  localStorage.setItem(
    'front6-chat-state',
    JSON.stringify({
      chats: [
        {
          id: 'chat-1',
          title: 'Alpha chat',
          messages: [
            {
              id: 'm-1',
              role: 'user',
              content: 'hello alpha',
              createdAt: new Date().toISOString(),
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'chat-2',
          title: 'Beta chat',
          messages: [
            {
              id: 'm-2',
              role: 'assistant',
              content: 'last beta message',
              createdAt: new Date().toISOString(),
            },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      activeChatId: 'chat-1',
      loading: false,
      error: null,
      searchQuery: '',
    }),
  )
}

describe('criteria integration', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.pushState({}, '', '/')
  })

  it('restores chat by id when opening /chat/:id directly', async () => {
    seedChatsState()
    window.history.pushState({}, '', '/chat/chat-2')

    render(<App />)

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Beta chat' })).toBeInTheDocument()
    })
  })

  it('redirects to / when chat id from URL does not exist', async () => {
    seedChatsState()
    window.history.pushState({}, '', '/chat/missing-id')

    render(<App />)

    await waitFor(() => {
      expect(window.location.pathname).toBe('/')
    })
  })

  it('deletes active chat with confirmation and navigates to root', async () => {
    seedChatsState()
    window.history.pushState({}, '', '/chat/chat-1')
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(<App />)

    await userEvent.click(screen.getAllByRole('button', { name: 'Del' })[0])

    await waitFor(() => {
      expect(window.location.pathname).toBe('/')
    })
  })

  it('searches chats by last message content', async () => {
    seedChatsState()

    render(<App />)

    await userEvent.type(screen.getByPlaceholderText('Поиск по чатам'), 'beta')

    expect(screen.getByText('Beta chat')).toBeInTheDocument()
    expect(screen.queryByText('Alpha chat')).not.toBeInTheDocument()
  })
})
