import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useChat } from '../../app/providers/ChatContext'

export function Sidebar() {
  const navigate = useNavigate()
  const { filteredChats, state, createChat, setActiveChat, deleteChat, renameChat, setSearchQuery } = useChat()
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [titleDraft, setTitleDraft] = useState('')

  const activeChatId = state.activeChatId

  const emptySearchText = useMemo(() => {
    if (!state.searchQuery.trim()) {
      return 'Чатов пока нет. Создайте первый диалог.'
    }
    return 'По вашему запросу чаты не найдены.'
  }, [state.searchQuery])

  const handleCreateChat = () => {
    const chatId = createChat()
    setActiveChat(chatId)
    navigate(`/chat/${chatId}`)
  }

  const handleDeleteChat = (id: string) => {
    const confirmed = window.confirm('Удалить чат без возможности восстановления?')
    if (!confirmed) {
      return
    }

    const isActive = id === activeChatId
    deleteChat(id)

    if (isActive) {
      navigate('/')
    }
  }

  const beginRename = (id: string, currentTitle: string) => {
    setEditingChatId(id)
    setTitleDraft(currentTitle)
  }

  const submitRename = (event: FormEvent, id: string) => {
    event.preventDefault()
    renameChat(id, titleDraft)
    setEditingChatId(null)
    setTitleDraft('')
  }

  return (
    <aside className="sidebar">
      <button className="primary-button" onClick={handleCreateChat} type="button">
        Новый чат
      </button>

      <input
        className="search-input"
        type="search"
        placeholder="Поиск по чатам"
        value={state.searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
      />

      <ul className="chat-list">
        {filteredChats.map((chat) => {
          const isActive = chat.id === activeChatId
          const lastMessage = chat.messages[chat.messages.length - 1]?.content ?? 'Без сообщений'
          return (
            <li key={chat.id} className={isActive ? 'chat-item active' : 'chat-item'}>
              {editingChatId === chat.id ? (
                <form onSubmit={(event) => submitRename(event, chat.id)}>
                  <input
                    className="rename-input"
                    autoFocus
                    value={titleDraft}
                    onChange={(event) => setTitleDraft(event.target.value)}
                    onBlur={(event) => {
                      renameChat(chat.id, event.target.value)
                      setEditingChatId(null)
                    }}
                  />
                </form>
              ) : (
                <button
                  className="chat-select-button"
                  type="button"
                  onClick={() => {
                    setActiveChat(chat.id)
                    navigate(`/chat/${chat.id}`)
                  }}
                >
                  <strong>{chat.title}</strong>
                  <span>{lastMessage}</span>
                </button>
              )}

              <div className="chat-actions">
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => beginRename(chat.id, chat.title)}
                >
                  Edit
                </button>
                <button className="ghost-button" type="button" onClick={() => handleDeleteChat(chat.id)}>
                  Del
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {filteredChats.length === 0 ? <p className="empty-state">{emptySearchText}</p> : null}
    </aside>
  )
}
