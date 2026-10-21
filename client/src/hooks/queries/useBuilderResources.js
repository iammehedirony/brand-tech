import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createSavedBuild,
  deleteSavedBuild,
  estimateBuilder,
  fetchBuilderParts,
  listSavedBuilds,
  updateSavedBuild,
  validateBuilder,
} from '../../lib/services/builderService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useBuilderPartsQuery() {
  return useQuery({
    queryKey: queryKeys.builder.parts(),
    queryFn: () => fetchBuilderParts(),
  })
}

export function useSavedBuildsQuery(enabled) {
  return useQuery({
    queryKey: queryKeys.builder.builds,
    queryFn: listSavedBuilds,
    enabled,
  })
}

export function useBuilderMutations() {
  const queryClient = useQueryClient()
  const invalidateBuilds = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.builder.builds })

  return {
    validateMutation: useMutation({ mutationFn: validateBuilder }),
    estimateMutation: useMutation({ mutationFn: estimateBuilder }),
    createMutation: useMutation({
      mutationFn: createSavedBuild,
      onSuccess: invalidateBuilds,
    }),
    updateMutation: useMutation({
      mutationFn: updateSavedBuild,
      onSuccess: invalidateBuilds,
    }),
    deleteMutation: useMutation({
      mutationFn: deleteSavedBuild,
      onSuccess: invalidateBuilds,
    }),
  }
}
