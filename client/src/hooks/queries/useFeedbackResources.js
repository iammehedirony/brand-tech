import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createQuestion,
  createReview,
  deleteReview,
  fetchQuestions,
  fetchReviews,
  updateReview,
} from '../../lib/services/feedbackService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useProductFeedback(productId) {
  const reviewsQuery = useQuery({
    queryKey: queryKeys.feedback.reviews(productId),
    queryFn: () => fetchReviews(productId),
    enabled: Boolean(productId),
  })
  const questionsQuery = useQuery({
    queryKey: queryKeys.feedback.questions(productId),
    queryFn: () => fetchQuestions(productId),
    enabled: Boolean(productId),
  })
  return { reviewsQuery, questionsQuery }
}

export function useFeedbackMutations(productId) {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.feedback.reviews(productId) })
    queryClient.invalidateQueries({ queryKey: queryKeys.feedback.questions(productId) })
  }
  return {
    reviewMutation: useMutation({ mutationFn: createReview, onSuccess: refresh }),
    updateReviewMutation: useMutation({ mutationFn: updateReview, onSuccess: refresh }),
    deleteReviewMutation: useMutation({ mutationFn: deleteReview, onSuccess: refresh }),
    questionMutation: useMutation({ mutationFn: createQuestion, onSuccess: refresh }),
  }
}
