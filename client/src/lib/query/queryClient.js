import {
  MutationCache,
  QueryCache,
  QueryClient,
} from '@tanstack/react-query'

function logQueryError(error, query) {
  console.error('Query failed:', {
    key: query.queryKey,
    error: error.apiError || error,
  })
}

function logMutationError(error, _variables, _context, mutation) {
  console.error('Mutation failed:', {
    key: mutation.options.mutationKey,
    error: error.apiError || error,
  })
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
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})

