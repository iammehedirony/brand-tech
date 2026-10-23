import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelOrder,
  createOrder,
  getOrder,
  listOrders,
  previewCheckout,
} from '../../lib/services/orderService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.all,
    queryFn: listOrders,
    enabled,
  })
}

export function useOrder(id, enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () => getOrder(id),
    enabled: Boolean(id) && enabled,
  })
}

export function useCheckoutMutations() {
  const queryClient = useQueryClient()
  const refreshOrders = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.orders.all })

  return {
    previewMutation: useMutation({ mutationFn: previewCheckout }),
    orderMutation: useMutation({
      mutationFn: createOrder,
      onSuccess: (order) => {
        queryClient.setQueryData(queryKeys.orders.detail(order.id), order)
        queryClient.removeQueries({
          queryKey: queryKeys.orders.all,
          exact: true,
        })
        queryClient.invalidateQueries({ queryKey: queryKeys.commerce.cart })
        queryClient.invalidateQueries({ queryKey: queryKeys.user.addresses })
      },
    }),
    cancelMutation: useMutation({
      mutationFn: cancelOrder,
      onSuccess: (order) => {
        queryClient.setQueryData(queryKeys.orders.detail(order.id), order)
        refreshOrders()
      },
    }),
  }
}

