import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeHighlight from 'rehype-highlight'
import 'highlight.js/styles/github-dark.css'
import type { Message } from '../../types/chat'

interface MessageListProps {
  messages: Message[]
}

export function MessageList({ messages }: MessageListProps) {
  if (messages.length === 0) {
    return <div className="empty-chat">Начните диалог: задайте первый вопрос.</div>
  }

  return (
    <div className="message-list">
      {messages.map((message) => (
        <article key={message.id} className={`message message-${message.role}`}>
          <header>{message.role === 'user' ? 'Вы' : 'Ассистент'}</header>
          <Markdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
            {message.content || '...'}
          </Markdown>
        </article>
      ))}
    </div>
  )
}
