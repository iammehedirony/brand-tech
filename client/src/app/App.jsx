import { CommerceProvider } from '../context/CommerceContext'
import { DbProvider } from '../context/DbContext'
import AppRouter from './router'

export default function App() {
  return (
    <DbProvider>
      <CommerceProvider>
        <AppRouter />
      </CommerceProvider>
    </DbProvider>
  )
}
