import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '../lib/query/queryClient'
import AppRouter from './router'
import ErrorBoundary from '../components/ui/ErrorBoundary'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
    </QueryClientProvider>
  )
}
