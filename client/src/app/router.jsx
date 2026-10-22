import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AdminRoute from '../components/auth/AdminRoute'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import StorefrontLayout from '../components/layout/StorefrontLayout'

const AdminDashboard = lazy(() => import('../components/admin/AdminDashboard'))
const AdminSection = lazy(() => import('../components/admin/AdminSection'))
const AdminShell = lazy(() => import('../components/admin/AdminShell'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const BrandsPage = lazy(() => import('../pages/BrandsPage'))
const CartPage = lazy(() => import('../pages/CartPage'))
const CategoriesPage = lazy(() => import('../pages/CategoriesPage'))
const CategoryPage = lazy(() => import('../pages/CategoryPage'))
const CheckoutPage = lazy(() => import('../pages/CheckoutPage'))
const HomePage = lazy(() => import('../pages/HomePage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const OrderConfirmationPage = lazy(() => import('../pages/OrderConfirmationPage'))
const ProductPage = lazy(() => import('../pages/ProductPage'))
const ReturnPolicyPage = lazy(() => import('../pages/ReturnPolicyPage'))
const SearchPage = lazy(() => import('../pages/SearchPage'))
const ShowroomsPage = lazy(() => import('../pages/ShowroomsPage'))
const WarrantyPolicyPage = lazy(() => import('../pages/WarrantyPolicyPage'))
const WishlistPage = lazy(() => import('../pages/WishlistPage'))

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="bt-route-loading" role="status">Loading page...</div>}>
        <Routes>
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminShell />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path=":section" element={<AdminSection />} />
        </Route>

        <Route element={<StorefrontLayout />}>
          <Route index element={<HomePage />} />
          <Route path="p/:productId" element={<ProductPage />} />
          <Route path="brands" element={<BrandsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="c/:categorySlug" element={<CategoryPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="return-policy" element={<ReturnPolicyPage />} />
          <Route path="warranty-policy" element={<WarrantyPolicyPage />} />
          <Route path="showrooms" element={<ShowroomsPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route
            path="checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route path="order-confirmation" element={<ProtectedRoute><OrderConfirmationPage /></ProtectedRoute>} />
          <Route path="account" element={<AccountPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
