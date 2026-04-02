import { useState, type FormEvent } from 'react'
import { useChat } from '../../app/providers/ChatContext'
import { MessageList } from './MessageList'

export function ChatWindow() {
  const { activeChat, sendMessage, state } = useChat()
  const [text, setText] = useState('')

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const value = text.trim()
    if (!value) {
      return
    }

    setText('')
    await sendMessage(value)
  }

  return (
    <section className="chat-window">
      <div className="chat-header">
        <h1>{activeChat?.title ?? 'Выберите чат или создайте новый'}</h1>
        {state.error ? <p className="error-text">{state.error}</p> : null}
      </div>

      <MessageList messages={activeChat?.messages ?? []} />

      <form className="message-form" onSubmit={onSubmit}>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Введите сообщение"
          rows={4}
        />
        <button className="primary-button" type="submit" disabled={state.loading}>
          {state.loading ? 'Отправка...' : 'Отправить'}
        </button>
      </form>
    </section>
  )
}
