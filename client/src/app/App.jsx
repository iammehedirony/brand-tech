import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/query/queryClient'
import AppRouter from './router'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppRouter />
    </QueryClientProvider>
  )
}
