import { ChatProvider } from './app/providers/ChatProvider'
import { AppRoutes } from './app/router/routes'
import './styles.css'

export default function App() {
  return (
    <ChatProvider>
      <AppRoutes />
    </ChatProvider>
  )
}
