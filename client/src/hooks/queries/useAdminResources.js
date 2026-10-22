import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteAdminProduct,
  getAdminOrder,
  getAdminOrders,
  listAdminProducts,
  listAdminTags,
  listAdminUsers,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
  updateAdminProductStatus,
} from '../../lib/services/adminService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useAdminProducts(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.products,
    queryFn: listAdminProducts,
    enabled,
    retry: false,
  })
}

export function useAdminTags(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.tags,
    queryFn: listAdminTags,
    enabled,
    retry: false,
  })
}

export function useAdminOrders(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.orders,
    queryFn: getAdminOrders,
    enabled,
    retry: false,
  })
}

export function useAdminOrder(id, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.order(id),
    queryFn: () => getAdminOrder(id),
    enabled: Boolean(id) && enabled,
    retry: false,
  })
}

export function useAdminUsers(params = {}, enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.users(params),
    queryFn: () => listAdminUsers(params),
    enabled,
    retry: false,
  })
}

export function useAdminMutations() {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.tags })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.usersRoot })
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
  }
  return {
    updateOrderStatus: useMutation({ mutationFn: updateAdminOrderStatus, onSuccess: refresh }),
    updatePaymentStatus: useMutation({ mutationFn: updateAdminPaymentStatus, onSuccess: refresh }),
    updateProductStatus: useMutation({ mutationFn: updateAdminProductStatus, onSuccess: refresh }),
    deleteProduct: useMutation({ mutationFn: deleteAdminProduct, onSuccess: refresh }),
  }
}

