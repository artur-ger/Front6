import { BrowserRouter, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { useChat } from '../providers/ChatContext'
import { Sidebar } from '../../components/sidebar/Sidebar'
import { ChatWindow } from '../../components/chat/ChatWindow'

function ChatPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state, setActiveChat } = useChat()

  useEffect(() => {
    if (!id) {
      return
    }

    const exists = state.chats.some((chat) => chat.id === id)
    if (!exists) {
      navigate('/', { replace: true })
      return
    }

    setActiveChat(id)
  }, [id, navigate, setActiveChat, state.chats])

  return <ChatWindow />
}

function RootPage() {
  const { state } = useChat()

  if (state.activeChatId) {
    return <Navigate to={`/chat/${state.activeChatId}`} replace />
  }

  return <ChatWindow />
}

function AppLayout() {
  return (
    <div className="layout">
      <Sidebar />
      <main className="content">
        <Routes>
          <Route path="/" element={<RootPage />} />
          <Route path="/chat/:id" element={<ChatPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  )
}
