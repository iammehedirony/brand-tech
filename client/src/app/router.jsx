import { BrowserRouter, Route, Routes, useParams } from 'react-router-dom'
import AdminDashboard from '../components/admin/AdminDashboard'
import AdminSection from '../components/admin/AdminSection'
import AdminShell from '../components/admin/AdminShell'
import StorefrontLayout from '../components/layout/StorefrontLayout'
import AccountPage from '../pages/AccountPage'
import BuilderPage from '../pages/BuilderPage'
import CartPage from '../pages/CartPage'
import CategoriesPage from '../pages/CategoriesPage'
import CategoryPage from '../pages/CategoryPage'
import CheckoutPage from '../pages/CheckoutPage'
import ComparePage from '../pages/ComparePage'
import HomePage from '../pages/HomePage'
import NotFoundPage from '../pages/NotFoundPage'
import OffersPage from '../pages/OffersPage'
import ProductPage from '../pages/ProductPage'
import SearchPage from '../pages/SearchPage'
import SupportPage from '../pages/SupportPage'
import TrackOrderPage from '../pages/TrackOrderPage'
import WishlistPage from '../pages/WishlistPage'

function BuilderRoute() {
  const { payload } = useParams()
  return <BuilderPage key={payload || 'builder'} />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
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
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="support/track-order" element={<TrackOrderPage />} />
          <Route path="support/compare" element={<ComparePage />} />
          <Route path="support/*" element={<SupportPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
