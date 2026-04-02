import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatProvider } from './ChatProvider'
import { useChat } from './ChatContext'

const { requestGigaChatCompletionMock } = vi.hoisted(() => ({
  requestGigaChatCompletionMock: vi.fn(
    async ({ onChunk }: { onChunk: (value: string) => void }) => {
      onChunk('mock-assistant-answer')
      return 'mock-assistant-answer'
    },
  ),
}))

vi.mock('../../api/gigachat', () => ({
  requestGigaChatCompletion: requestGigaChatCompletionMock,
}))

function Harness() {
  const { state, activeChat, createChat, setActiveChat, sendMessage } = useChat()

  return (
    <div>
      <button type="button" onClick={() => createChat()}>
        create
      </button>
      <button
        type="button"
        onClick={() => {
          if (state.chats[0]) {
            setActiveChat(state.chats[0].id)
          }
        }}
      >
        select-first
      </button>
      <button
        type="button"
        onClick={() => {
          if (state.chats[1]) {
            setActiveChat(state.chats[1].id)
          }
        }}
      >
        select-second
      </button>
      <button type="button" onClick={() => sendMessage('first user message for title generation')}
      >
        send
      </button>

      <div data-testid="active-chat-id">{state.activeChatId ?? ''}</div>
      <div data-testid="active-chat-title">{activeChat?.title ?? ''}</div>
      <div data-testid="active-chat-msg-count">{activeChat?.messages.length ?? 0}</div>
      <div data-testid="all-chats-count">{state.chats.length}</div>
      <div data-testid="first-chat-msg-count">{state.chats[0]?.messages.length ?? 0}</div>
      <div data-testid="second-chat-msg-count">{state.chats[1]?.messages.length ?? 0}</div>
    </div>
  )
}

describe('ChatProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    requestGigaChatCompletionMock.mockClear()
  })

  it('creates chat and sets it active', async () => {
    render(
      <ChatProvider>
        <Harness />
      </ChatProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'create' }))

    expect(screen.getByTestId('all-chats-count').textContent).toBe('1')
    expect(screen.getByTestId('active-chat-id').textContent).toContain('chat-')
  })

  it('keeps messages when switching between chats', async () => {
    render(
      <ChatProvider>
        <Harness />
      </ChatProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'create' }))
    await userEvent.click(screen.getByRole('button', { name: 'send' }))

    await waitFor(() => {
      expect(screen.getByTestId('active-chat-msg-count').textContent).toBe('2')
    })

    await userEvent.click(screen.getByRole('button', { name: 'create' }))
    await userEvent.click(screen.getByRole('button', { name: 'send' }))

    await waitFor(() => {
      expect(screen.getByTestId('active-chat-msg-count').textContent).toBe('2')
    })

    await userEvent.click(screen.getByRole('button', { name: 'select-second' }))
    expect(screen.getByTestId('active-chat-msg-count').textContent).toBe('2')

    await userEvent.click(screen.getByRole('button', { name: 'select-first' }))
    expect(screen.getByTestId('active-chat-msg-count').textContent).toBe('2')
  })

  it('hydrates chat state from localStorage', () => {
    localStorage.setItem(
      'front6-chat-state',
      JSON.stringify({
        chats: [
          {
            id: 'chat-1',
            title: 'Recovered chat',
            messages: [],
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

    render(
      <ChatProvider>
        <Harness />
      </ChatProvider>,
    )

    expect(screen.getByTestId('active-chat-title').textContent).toBe('Recovered chat')
  })

  it('generates title from first message and sends full context to api', async () => {
    render(
      <ChatProvider>
        <Harness />
      </ChatProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'send' }))

    await waitFor(() => {
      expect(screen.getByTestId('active-chat-title').textContent).toContain(
        'first user message for title generation',
      )
    })

    expect(requestGigaChatCompletionMock).toHaveBeenCalledTimes(1)
    const firstCallArg = requestGigaChatCompletionMock.mock.calls[0][0] as {
      messages: Array<{ role: string; content: string }>
    }

    expect(firstCallArg.messages[0].role).toBe('system')
    expect(firstCallArg.messages[1]).toEqual({
      role: 'user',
      content: 'first user message for title generation',
    })
  })
})
