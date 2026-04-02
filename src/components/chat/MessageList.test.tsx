import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MessageList } from './MessageList'

describe('MessageList', () => {
  it('renders markdown and code blocks', () => {
    const { container } = render(
      <MessageList
        messages={[
          {
            id: 'm-1',
            role: 'assistant',
            content: '## Header\n\n```ts\nconst a = 1\n```',
            createdAt: new Date().toISOString(),
          },
        ]}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Header' })).toBeInTheDocument()
    expect(container.querySelector('pre code')).not.toBeNull()
    expect(container.textContent).toContain('const a = 1')
  })

  it('shows empty state when there are no messages', () => {
    render(<MessageList messages={[]} />)

    expect(screen.getByText('Начните диалог: задайте первый вопрос.')).toBeInTheDocument()
  })
})
