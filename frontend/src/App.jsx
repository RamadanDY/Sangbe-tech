import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage.jsx'
import ShopCatalogue from './pages/ShopCatalogue.jsx'
import ProductPage from './pages/ProductPage.jsx'
import ShoppingCart from './pages/ShoppingCart.jsx'
import Checkout from './pages/Checkout.jsx'
import RequireCustomer from './components/RequireCustomer.jsx'
import AuthPage from './pages/AuthPage.jsx'
import AccountPage from './pages/AccountPage.jsx'
import MyOrders from './pages/MyOrders.jsx'
import AboutUs from './pages/AboutUs.jsx'
import ContactUs from './pages/ContactUs.jsx'
import NotFound from './pages/NotFound.jsx'
import CartToast from './components/CartToast.jsx'
import RequireAdmin from './components/RequireAdmin.jsx'
import VerifyEmail from './pages/VerifyEmail.jsx'
import ForgotPassword from './pages/ForgotPassword.jsx'
import ResetPassword from './pages/ResetPassword.jsx'

// Admin pages are code-split so shoppers don't download them.
const AdminLogin = lazy(() => import('./pages/AdminLogin.jsx'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'))
const AdminProducts = lazy(() => import('./pages/AdminProducts.jsx'))
const AdminAddProduct = lazy(() => import('./pages/AdminAddProduct.jsx'))
const AdminOrders = lazy(() => import('./pages/AdminOrders.jsx'))
const AdminOrderDetail = lazy(() => import('./pages/AdminOrderDetail.jsx'))
const AdminFinance = lazy(() => import('./pages/AdminFinance.jsx'))
const AdminSalesReport = lazy(() => import('./pages/AdminSalesReport.jsx'))
const AdminUsers = lazy(() => import('./pages/AdminUsers.jsx'))
const AdminDeliveryZones = lazy(() => import('./pages/AdminDeliveryZones.jsx'))

const AdminFallback = <div className="p-8 text-center font-body text-body-md text-on-surface-variant">Loading…</div>

function App() {
  return (
    <BrowserRouter>
      <CartToast />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopCatalogue />} />
        <Route path="/product/:slug" element={<ProductPage />} />
        <Route path="/cart" element={<ShoppingCart />} />
        <Route path="/checkout" element={<RequireCustomer><Checkout /></RequireCustomer>} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/orders" element={<MyOrders />} />
        <Route path="/about" element={<AboutUs />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/admin/login" element={<Suspense fallback={AdminFallback}><AdminLogin /></Suspense>} />
        <Route path="/admin" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminDashboard /></Suspense></RequireAdmin>} />
        <Route path="/admin/products" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminProducts /></Suspense></RequireAdmin>} />
        <Route path="/admin/products/new" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminAddProduct /></Suspense></RequireAdmin>} />
        <Route path="/admin/products/:slug/edit" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminAddProduct /></Suspense></RequireAdmin>} />
        <Route path="/admin/orders" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminOrders /></Suspense></RequireAdmin>} />
        <Route path="/admin/orders/:id" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminOrderDetail /></Suspense></RequireAdmin>} />
        <Route path="/admin/sales" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminSalesReport /></Suspense></RequireAdmin>} />
        <Route path="/admin/finance" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminFinance /></Suspense></RequireAdmin>} />
        <Route path="/admin/users" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminUsers /></Suspense></RequireAdmin>} />
        <Route path="/admin/delivery" element={<RequireAdmin><Suspense fallback={AdminFallback}><AdminDeliveryZones /></Suspense></RequireAdmin>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
