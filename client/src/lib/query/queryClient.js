import {
  MutationCache,
  QueryCache,
  QueryClient,
} from '@tanstack/react-query'
import { getApiErrorMessage } from '../apiError'

function logQueryError(error, query) {
  if (import.meta.env.DEV) {
    console.error('Query failed:', {
      key: query.queryKey,
      error: getApiErrorMessage(error),
    })
  }
}

function logMutationError(error, _variables, _context, mutation) {
  if (import.meta.env.DEV) {
    console.error('Mutation failed:', {
      key: mutation.options.mutationKey,
      error: getApiErrorMessage(error),
    })
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: logQueryError }),
  mutationCache: new MutationCache({ onError: logMutationError }),
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      retry: (failureCount, error) => {
        if (error.response?.status === 401 || error.response?.status === 403) {
          return false
        }
        return failureCount < 2
      },
      refetchOnWindowFocus: 'always',
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
    },
  },
})
