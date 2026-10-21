import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  deleteAdminProduct,
  getAdminOrder,
  getAdminOrders,
  getAdminProductsReport,
  getAdminSalesReport,
  getAdminSummary,
  listAdminProducts,
  listAdminUsers,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
  updateAdminProductStatus,
} from '../../lib/services/adminService'
import { queryKeys } from '../../lib/query/queryKeys'

export function useAdminSummary(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.summary,
    queryFn: getAdminSummary,
    enabled,
    retry: false,
  })
}

export function useAdminProducts(enabled = true) {
  return useQuery({
    queryKey: queryKeys.admin.products,
    queryFn: listAdminProducts,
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

export function useAdminReports(params = {}, enabled = true) {
  return {
    sales: useQuery({
      queryKey: queryKeys.admin.report('sales', params),
      queryFn: () => getAdminSalesReport(params),
      enabled,
      retry: false,
    }),
    products: useQuery({
      queryKey: queryKeys.admin.report('products', params),
      queryFn: () => getAdminProductsReport(params),
      enabled,
      retry: false,
    }),
  }
}

export function useAdminMutations() {
  const queryClient = useQueryClient()
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.summary })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.products })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.orders })
    queryClient.invalidateQueries({ queryKey: queryKeys.admin.usersRoot })
    queryClient.invalidateQueries({ queryKey: queryKeys.products.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.catalog.snapshot })
    queryClient.invalidateQueries({ queryKey: queryKeys.cms.home })
  }
  return {
    updateOrderStatus: useMutation({ mutationFn: updateAdminOrderStatus, onSuccess: refresh }),
    updatePaymentStatus: useMutation({ mutationFn: updateAdminPaymentStatus, onSuccess: refresh }),
    updateProductStatus: useMutation({ mutationFn: updateAdminProductStatus, onSuccess: refresh }),
    deleteProduct: useMutation({ mutationFn: deleteAdminProduct, onSuccess: refresh }),
  }
}
