import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom'
import ProtectedRoute from '../components/auth/ProtectedRoute'
import StorefrontLayout from '../components/layout/StorefrontLayout'

const AdminDashboard = lazy(() => import('../components/admin/AdminDashboard'))
const AdminSection = lazy(() => import('../components/admin/AdminSection'))
const AdminShell = lazy(() => import('../components/admin/AdminShell'))
const AccountPage = lazy(() => import('../pages/AccountPage'))
const BuilderPage = lazy(() => import('../pages/BuilderPage'))
const CartPage = lazy(() => import('../pages/CartPage'))
const CategoriesPage = lazy(() => import('../pages/CategoriesPage'))
const CategoryPage = lazy(() => import('../pages/CategoryPage'))
const CheckoutPage = lazy(() => import('../pages/CheckoutPage'))
const ComparePage = lazy(() => import('../pages/ComparePage'))
const HomePage = lazy(() => import('../pages/HomePage'))
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'))
const OffersPage = lazy(() => import('../pages/OffersPage'))
const OrderConfirmationPage = lazy(() => import('../pages/OrderConfirmationPage'))
const ProductPage = lazy(() => import('../pages/ProductPage'))
const SearchPage = lazy(() => import('../pages/SearchPage'))
const SupportPage = lazy(() => import('../pages/SupportPage'))
const TrackOrderPage = lazy(() => import('../pages/TrackOrderPage'))
const WishlistPage = lazy(() => import('../pages/WishlistPage'))

function BuilderRoute() {
  const { payload } = useParams()
  return <BuilderPage key={payload || 'builder'} />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="bt-route-loading" role="status">Loading page...</div>}>
        <Routes>
        <Route path="/admin" element={<AdminShell />}>
          <Route index element={<AdminDashboard />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path=":section" element={<AdminSection />} />
        </Route>

        <Route element={<StorefrontLayout />}>
          <Route index element={<HomePage />} />
          <Route path="p/:productId" element={<ProductPage />} />
          <Route path="builder" element={<BuilderRoute />} />
          <Route path="b/:payload" element={<BuilderRoute />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="c/:categorySlug" element={<CategoryPage />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="offers" element={<OffersPage />} />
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
          <Route path="support/track-order" element={<TrackOrderPage />} />
          <Route path="support/compare" element={<ComparePage />} />
          <Route path="support/*" element={<SupportPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
