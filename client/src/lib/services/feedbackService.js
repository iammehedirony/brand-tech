import { api } from '../api'

function normalizeReview(review) {
  return {
    ...review,
    userId: review.user?.id || review.userId,
    user: review.user?.name || review.user?.id || 'Customer',
    date: review.createdAt,
    text: review.text || '',
  }
}

function normalizeQuestion(question) {
  return {
    ...question,
    userId: question.user?.id || question.userId,
    q: question.question,
    user: question.user?.name || question.user?.id || 'Customer',
    date: question.createdAt,
  }
}

export async function fetchReviews(productId) {
  const response = await api.get(`/products/${productId}/reviews`)
  const data = response.data.data
  return {
    reviews: (data.reviews || []).map(normalizeReview),
    summary: data.summary || { total: 0, average: 0, breakdown: {} },
  }
}

export async function fetchQuestions(productId) {
  const response = await api.get(`/products/${productId}/questions`)
  return (response.data.data.questions || []).map(normalizeQuestion)
}

export async function createReview({ productId, ...payload }) {
  const response = await api.post(`/products/${productId}/reviews`, payload)
  return normalizeReview(response.data.data.review)
}

export async function updateReview({ id, ...payload }) {
  const response = await api.patch(`/reviews/${id}`, payload)
  return normalizeReview(response.data.data.review)
}

export async function deleteReview(id) {
  await api.delete(`/reviews/${id}`)
  return id
}

export async function createQuestion({ productId, question }) {
  const response = await api.post(`/products/${productId}/questions`, { question })
  return normalizeQuestion(response.data.data.question)
}
