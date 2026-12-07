// ============================================================================
// SweetCrumb Bakery - Main App Component
// ============================================================================

import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Outlet, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppProviders, useAuth, useUIStore } from '@/context';
import { CustomerLayout, AdminLayout } from '@/components/layout';

// -----------------------------------------------------------------------------
// Lazy-loaded Pages (Code Splitting)
// -----------------------------------------------------------------------------

// Customer Pages
const Home = lazy(() => import('@/pages/customer/Home').then(m => ({ default: m.Home })));
const Catalog = lazy(() => import('@/pages/customer/Catalog').then(m => ({ default: m.Catalog })));
const ProductDetail = lazy(() => import('@/pages/customer/ProductDetail').then(m => ({ default: m.ProductDetail })));
const Cart = lazy(() => import('@/pages/customer/Cart').then(m => ({ default: m.Cart })));
const Checkout = lazy(() => import('@/pages/customer/Checkout').then(m => ({ default: m.Checkout })));
const OrderSuccess = lazy(() => import('@/pages/customer/OrderSuccess').then(m => ({ default: m.OrderSuccess })));
const Orders = lazy(() => import('@/pages/customer/Orders').then(m => ({ default: m.Orders })));
const OrderDetail = lazy(() => import('@/pages/customer/OrderDetail').then(m => ({ default: m.OrderDetail })));
const Profile = lazy(() => import('@/pages/customer/Profile').then(m => ({ default: m.Profile })));
const CustomCake = lazy(() => import('@/pages/customer/CustomCake').then(m => ({ default: m.CustomCake })));
const CustomCakeRequests = lazy(() => import('@/pages/customer/CustomCakeRequests').then(m => ({ default: m.CustomCakeRequests })));
const Favorites = lazy(() => import('@/pages/customer/Favorites').then(m => ({ default: m.Favorites })));

// Auth Pages
const Login = lazy(() => import('@/pages/auth/Login').then(m => ({ default: m.Login })));
const Register = lazy(() => import('@/pages/auth/Register').then(m => ({ default: m.Register })));
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword').then(m => ({ default: m.ForgotPassword })));
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword').then(m => ({ default: m.ResetPassword })));

// Admin Pages
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard').then(m => ({ default: m.Dashboard })));
const AdminProducts = lazy(() => import('@/pages/admin/Products').then(m => ({ default: m.Products })));
const AdminProductForm = lazy(() => import('@/pages/admin/ProductForm').then(m => ({ default: m.ProductForm })));
const AdminOrders = lazy(() => import('@/pages/admin/Orders').then(m => ({ default: m.Orders })));
const AdminCategories = lazy(() => import('@/pages/admin/Categories').then(m => ({ default: m.Categories })));
const AdminPickupSchedule = lazy(() => import('@/pages/admin/PickupSchedule').then(m => ({ default: m.PickupSchedule })));
const AdminAnalytics = lazy(() => import('@/pages/admin/Analytics').then(m => ({ default: m.Analytics })));
const AdminCustomRequests = lazy(() => import('@/pages/admin/CustomRequests').then(m => ({ default: m.CustomRequests })));
const AdminCustomers = lazy(() => import('@/pages/admin/Customers').then(m => ({ default: m.Customers })));
const AdminInventory = lazy(() => import('@/pages/admin/Inventory').then(m => ({ default: m.Inventory })));
const AdminPayments = lazy(() => import('@/pages/admin/Payments').then(m => ({ default: m.Payments })));
const AdminPromotions = lazy(() => import('@/pages/admin/Promotions').then(m => ({ default: m.Promotions })));
const AdminSettings = lazy(() => import('@/pages/admin/Settings').then(m => ({ default: m.Settings })));

// -----------------------------------------------------------------------------
// Loading Fallback
// -----------------------------------------------------------------------------

function PageLoading() {
  return (
    <div className="container-page py-12 flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-body text-text-muted">Loading...</p>
      </div>
    </div>
  );
}

function SuspenseWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoading />}>
      {children}
    </Suspense>
  );
}

function NotFoundPage() {
  return (
    <section className="container-page py-20 text-center" aria-labelledby="not-found-title">
      <p className="text-sm font-semibold uppercase tracking-widest text-primary">404</p>
      <h1 id="not-found-title" className="mt-3 text-4xl font-display font-semibold text-charcoal-900">Page not found</h1>
      <p className="mt-4 text-text-muted">The page you are looking for does not exist.</p>
      <Link
        to="/"
        className="mt-8 inline-flex rounded-lg bg-primary px-5 py-3 font-medium text-white transition-colors hover:bg-primary/90"
      >
        Return to home
      </Link>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Protected Route Wrapper
// -----------------------------------------------------------------------------

interface ProtectedRouteProps {
  allowedRoles?: ('customer' | 'admin')[];
}

function ProtectedRoute({ allowedRoles = ['customer', 'admin'] }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, role } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoading />;

  if (!isAuthenticated || !role) {
    const loginPath = allowedRoles.length === 1 && allowedRoles[0] === 'admin'
      ? '/admin/login'
      : '/login';
    const requestedPath = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`${loginPath}?redirect=${requestedPath}`} replace />;
  }

  if (!allowedRoles.includes(role)) {
    // Authenticated but wrong role - redirect to their appropriate dashboard
    // instead of login page to avoid redirect loops
    return <Navigate to={role === 'admin' ? '/admin/dashboard' : '/'} replace />;
  }

  return <Outlet />;
}

// -----------------------------------------------------------------------------
// App Routes
// -----------------------------------------------------------------------------

function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes - Customer Layout */}
      <Route element={<CustomerLayout />}>
        <Route index element={<SuspenseWrapper><Home /></SuspenseWrapper>} />
        <Route path="catalog" element={<SuspenseWrapper><Catalog /></SuspenseWrapper>} />
        <Route path="product/:id" element={<SuspenseWrapper><ProductDetail /></SuspenseWrapper>} />
        <Route path="cart" element={<SuspenseWrapper><Cart /></SuspenseWrapper>} />

        {/* Auth Routes */}
        <Route path="login" element={<SuspenseWrapper><Login /></SuspenseWrapper>} />
        <Route path="register" element={<SuspenseWrapper><Register /></SuspenseWrapper>} />
        <Route path="forgot-password" element={<SuspenseWrapper><ForgotPassword /></SuspenseWrapper>} />
        <Route path="reset-password" element={<SuspenseWrapper><ResetPassword /></SuspenseWrapper>} />
        <Route path="admin/forgot-password" element={<SuspenseWrapper><ForgotPassword /></SuspenseWrapper>} />
        <Route path="admin/reset-password" element={<SuspenseWrapper><ResetPassword /></SuspenseWrapper>} />

        {/* Protected Customer Routes */}
        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route path="checkout" element={<SuspenseWrapper><Checkout /></SuspenseWrapper>} />
          <Route path="order-success/:orderId" element={<SuspenseWrapper><OrderSuccess /></SuspenseWrapper>} />
          <Route path="custom-cake" element={<SuspenseWrapper><CustomCake /></SuspenseWrapper>} />
          <Route path="custom-cake/requests" element={<SuspenseWrapper><CustomCakeRequests /></SuspenseWrapper>} />
          <Route path="orders" element={<SuspenseWrapper><Orders /></SuspenseWrapper>} />
          <Route path="orders/:id" element={<SuspenseWrapper><OrderDetail /></SuspenseWrapper>} />
          <Route path="profile" element={<SuspenseWrapper><Profile /></SuspenseWrapper>} />
          <Route path="favorites" element={<SuspenseWrapper><Favorites /></SuspenseWrapper>} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Dedicated admin login route, outside the protected admin layout */}
      <Route path="/admin/login" element={<SuspenseWrapper><Login /></SuspenseWrapper>} />

      {/* Admin Routes */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<SuspenseWrapper><AdminDashboard /></SuspenseWrapper>} />
          <Route path="products" element={<SuspenseWrapper><AdminProducts /></SuspenseWrapper>} />
          <Route path="products/new" element={<SuspenseWrapper><AdminProductForm /></SuspenseWrapper>} />
          <Route path="products/:id/edit" element={<SuspenseWrapper><AdminProductForm /></SuspenseWrapper>} />
          <Route path="orders" element={<SuspenseWrapper><AdminOrders /></SuspenseWrapper>} />
          <Route path="custom-requests" element={<SuspenseWrapper><AdminCustomRequests /></SuspenseWrapper>} />
          <Route path="customers" element={<SuspenseWrapper><AdminCustomers /></SuspenseWrapper>} />
          <Route path="inventory" element={<SuspenseWrapper><AdminInventory /></SuspenseWrapper>} />
          <Route path="payments" element={<SuspenseWrapper><AdminPayments /></SuspenseWrapper>} />
          <Route path="promotions" element={<SuspenseWrapper><AdminPromotions /></SuspenseWrapper>} />
          <Route path="categories" element={<SuspenseWrapper><AdminCategories /></SuspenseWrapper>} />
          <Route path="pickup" element={<SuspenseWrapper><AdminPickupSchedule /></SuspenseWrapper>} />
          <Route path="analytics" element={<SuspenseWrapper><AdminAnalytics /></SuspenseWrapper>} />
          <Route path="settings" element={<SuspenseWrapper><AdminSettings /></SuspenseWrapper>} />
          <Route path="settings/:section" element={<SuspenseWrapper><AdminSettings /></SuspenseWrapper>} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

// -----------------------------------------------------------------------------
// Main App
// -----------------------------------------------------------------------------

export default function App() {
  return (
    <AppProviders>
      <AppShell />
    </AppProviders>
  );
}

function AppShell() {
  const theme = useUIStore(state => state.theme);

  return (
    <>
      <AppRoutes />
      <Toaster position="top-right" theme={theme} />
    </>
  );
}