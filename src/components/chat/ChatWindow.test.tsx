import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import { ChatProvider } from '../../app/providers/ChatProvider'
import { ChatWindow } from './ChatWindow'

const { requestGigaChatCompletionMock } = vi.hoisted(() => ({
  requestGigaChatCompletionMock: vi.fn(
    async ({ onChunk }: { onChunk: (value: string) => void }) => {
      onChunk('assistant reply from api')
      return 'assistant reply from api'
    },
  ),
}))

vi.mock('../../api/gigachat', () => ({
  requestGigaChatCompletion: requestGigaChatCompletionMock,
}))

describe('ChatWindow', () => {
  beforeEach(() => {
    localStorage.clear()
    requestGigaChatCompletionMock.mockClear()
  })

  it('sends user message and renders assistant reply', async () => {
    render(
      <ChatProvider>
        <ChatWindow />
      </ChatProvider>,
    )

    await userEvent.type(screen.getByPlaceholderText('Введите сообщение'), 'Привет, как дела?')
    await userEvent.click(screen.getByRole('button', { name: 'Отправить' }))

    expect(screen.getAllByText('Привет, как дела?').length).toBeGreaterThan(0)

    await waitFor(() => {
      expect(screen.getByText('assistant reply from api')).toBeInTheDocument()
    })

    expect(requestGigaChatCompletionMock).toHaveBeenCalledTimes(1)
  })

  it('does not send empty message', async () => {
    render(
      <ChatProvider>
        <ChatWindow />
      </ChatProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Отправить' }))

    expect(requestGigaChatCompletionMock).not.toHaveBeenCalled()
  })
})
