import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  cancelOrder,
  createOrder,
  getOrder,
  listOrders,
  previewCheckout,
  validateCoupon,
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
    couponMutation: useMutation({ mutationFn: validateCoupon }),
    orderMutation: useMutation({
      mutationFn: createOrder,
      onSuccess: refreshOrders,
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
