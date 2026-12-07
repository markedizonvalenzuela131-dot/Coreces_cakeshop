// ============================================================================
// CorecesCake Admin - Admin Layout Component
// ============================================================================

import React, { ReactNode, useEffect, useMemo, useState } from 'react';
import { Outlet, Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useUIStore } from '@/context';
import { Sidebar, SidebarTrigger } from './Sidebar';
import { Footer } from './Footer';
import { cn } from '@/utils';
import { Button } from '@/components/ui';
import { Bell, User, LogOut, CheckCheck, PackageCheck, Sun, Moon } from 'lucide-react';
import { useAdminOrders } from '@/hooks';
import { formatDate } from '@/lib/utils';

interface AdminLayoutProps {
  children?: ReactNode;
  className?: string;
}

const ADMIN_NOTIFICATION_READ_KEY = 'corecescake-admin-read-notifications';

function loadReadAdminNotifications(): string[] {
  try {
    const stored = localStorage.getItem(ADMIN_NOTIFICATION_READ_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    return Array.isArray(parsed) && parsed.every(id => typeof id === 'string') ? parsed : [];
  } catch (error) {
    console.error('Unable to load admin notification state:', error);
    return [];
  }
}

export function AdminLayout({ children, className = '' }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>(loadReadAdminNotifications);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const theme = useUIStore(state => state.theme);
  const toggleTheme = useUIStore(state => state.toggleTheme);
  const isDark = theme === 'dark' || (
    theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const { orders, isLoading: ordersLoading, refresh: refreshOrders } = useAdminOrders();
  const notifications = useMemo(
    () => orders
      .filter(order => order.statusName === 'Pending')
      .map(order => ({
        id: `order:${order.orderId}`,
        order,
        isRead: readNotificationIds.includes(`order:${order.orderId}`),
      })),
    [orders, readNotificationIds]
  );
  const unreadCount = notifications.filter(notification => !notification.isRead).length;

  useEffect(() => {
    setSidebarOpen(false);
    setNotificationsOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOrdersUpdated = () => {
      void refreshOrders();
    };
    window.addEventListener('corecescake:orders-updated', handleOrdersUpdated);
    return () => window.removeEventListener('corecescake:orders-updated', handleOrdersUpdated);
  }, [refreshOrders]);

  useEffect(() => {
    if (!notificationsOpen && !userMenuOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [notificationsOpen, userMenuOpen]);

  const saveReadNotificationIds = (ids: string[]) => {
    setReadNotificationIds(ids);
    try {
      localStorage.setItem(ADMIN_NOTIFICATION_READ_KEY, JSON.stringify(ids));
    } catch (error) {
      console.error('Unable to save admin notification state:', error);
    }
  };

  const markAllNotificationsRead = () => {
    saveReadNotificationIds([
      ...new Set([...readNotificationIds, ...notifications.map(notification => notification.id)]),
    ]);
  };

  const openOrderNotification = (notificationId: string, orderId: string) => {
    saveReadNotificationIds([...new Set([...readNotificationIds, notificationId])]);
    setNotificationsOpen(false);
    navigate(`/admin/orders?order=${encodeURIComponent(orderId)}`);
  };

  return (
    <div className={cn('min-h-screen bg-warm-50 flex', className)}>
      {/* Sidebar */}
      <Sidebar
        collapsed={false}
        mobileOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(false)}
        userRole="admin"
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-border flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <SidebarTrigger onClick={() => setSidebarOpen(true)} />
            <h1 className="text-heading-lg font-display font-medium text-charcoal-900 hidden sm:block">
              {getPageTitle(location.pathname)}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Notifications */}
            <div className="relative">
              <Button
                variant="ghost"
                size="sm"
                className="relative"
                aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
                aria-expanded={notificationsOpen}
                aria-controls="admin-notifications-panel"
                onClick={() => setNotificationsOpen(open => !open)}
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-500 text-white text-[10px] font-medium rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Button>
              {notificationsOpen && (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setNotificationsOpen(false)}
                    aria-label="Close notifications"
                  />
                  <section
                    id="admin-notifications-panel"
                    className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] sm:w-96 overflow-hidden rounded-xl border border-border bg-white shadow-xl"
                    aria-label="Admin notifications"
                  >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                      <div>
                        <h2 className="text-body font-semibold text-charcoal-900">Notifications</h2>
                        <p className="text-caption text-text-muted">
                          {unreadCount ? `${unreadCount} new order${unreadCount === 1 ? '' : 's'} need attention` : 'Order updates'}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1"
                        onClick={markAllNotificationsRead}
                        disabled={!unreadCount}
                      >
                        <CheckCheck className="h-4 w-4" />
                        Mark all read
                      </Button>
                    </div>
                    <div className="max-h-80 overflow-y-auto">
                      {ordersLoading ? (
                        <p className="px-4 py-8 text-center text-body-sm text-text-muted">Loading notifications…</p>
                      ) : notifications.length ? (
                        notifications.map(({ id, order, isRead }) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => openOrderNotification(id, order.orderId)}
                            className={cn(
                              'flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-warm-50 last:border-b-0',
                              !isRead && 'bg-primary/5'
                            )}
                          >
                            <span className="mt-0.5 rounded-full bg-primary/10 p-2 text-primary">
                              <PackageCheck className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-body-sm font-medium text-charcoal-900">
                                Order awaiting confirmation
                              </span>
                              <span className="mt-0.5 block truncate text-caption text-text-muted">
                                {order.customerName} · {order.orderId}
                              </span>
                              <span className="mt-1 block text-caption text-text-muted">
                                {formatDate(order.orderDate)}
                              </span>
                            </span>
                            {!isRead && <span className="mt-2 h-2 w-2 flex-shrink-0 rounded-full bg-primary" />}
                          </button>
                        ))
                      ) : (
                        <p className="px-4 py-8 text-center text-body-sm text-text-muted">
                          You’re all caught up. No pending orders.
                        </p>
                      )}
                    </div>
                    <Link
                      to="/admin/orders"
                      onClick={() => setNotificationsOpen(false)}
                      className="block border-t border-border px-4 py-3 text-center text-body-sm font-medium text-primary hover:bg-warm-50"
                    >
                      View all orders
                    </Link>
                  </section>
                </>
              )}
            </div>

            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
              title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>

            {/* User Menu */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                aria-label="Open admin profile menu"
                title="Profile"
                aria-expanded={userMenuOpen}
              >
                <span className="w-8 h-8 rounded-full bg-primary-light flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" aria-hidden="true" />
                </span>
              </Button>

              {userMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setUserMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl border border-border shadow-lg py-2 z-50">
                    <button
                      onClick={() => {
                        logout();
                        setUserMenuOpen(false);
                        navigate('/admin/login', { replace: true });
                      }}
                      className="flex items-center gap-3 w-full px-4 py-2 text-body-sm text-rose-600 hover:bg-warm-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          {children ?? <Outlet />}
        </main>

        {/* Admin Footer */}
        <Footer variant="admin" />
      </div>
    </div>
  );
}

function getPageTitle(pathname: string): string {
  const titles: Record<string, string> = {
    '/admin': 'Dashboard',
    '/admin/products': 'Products',
    '/admin/products/create': 'Create Product',
    '/admin/products/edit': 'Edit Product',
    '/admin/categories': 'Categories',
    '/admin/inventory': 'Inventory',
    '/admin/orders': 'Orders',
    '/admin/orders/': 'Order Detail',
    '/admin/custom-requests': 'Custom Requests',
    '/admin/customers': 'Customers',
    '/admin/pickup': 'Pickup & Delivery',
    '/admin/payments': 'Payments',
    '/admin/promotions': 'Promotions',
    '/admin/analytics': 'Analytics',
    '/admin/settings': 'Settings',
  };

  // Match dynamic routes
  for (const [path, title] of Object.entries(titles)) {
    if (pathname === path || (path.endsWith('/') && pathname.startsWith(path))) {
      return title;
    }
  }

  return 'Admin';
}

// Layout for login page
export function AdminAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-border shadow-sm p-8">
          <div className="text-center mb-8">
            <Link to="/admin" className="inline-flex items-center justify-center w-16 h-16 rounded-xl bg-primary mx-auto mb-4">
              <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </Link>
            <h1 className="text-display-sm font-display font-medium text-charcoal-900">Admin Sign In</h1>
            <p className="text-body text-text-muted mt-2">Enter your credentials to access the dashboard</p>
          </div>
          {children}
        </div>
        <p className="text-center text-body-sm text-text-muted mt-6">
          © {new Date().getFullYear()} CorecesCake Admin. Internal use only.
        </p>
      </div>
    </div>
  );
}

// Layout for settings pages
export function AdminSettingsLayout({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const location = useLocation();

  const settingsNav = [
    { label: 'General', href: '/admin/settings', icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg> },
    { label: 'Appearance', href: '/admin/settings/appearance', icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg> },
    { label: 'Notifications', href: '/admin/settings/notifications', icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg> },
    { label: 'Integrations', href: '/admin/settings/integrations', icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg> },
    { label: 'Security', href: '/admin/settings/security', icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg> },
    { label: 'Users & Roles', href: '/admin/settings/users', icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg> },
  ];

  return (
    <AdminLayout>
      <div className={cn('max-w-4xl mx-auto', className)}>
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Settings Sidebar */}
          <aside className="lg:w-56 flex-shrink-0">
            <nav className="bg-white rounded-xl border border-border overflow-hidden" aria-label="Settings navigation">
              <ul role="list">
                {settingsNav.map((item, index) => (
                  <li key={index}>
                    <NavLink
                      to={item.href}
                      className={({ isActive }: { isActive: boolean }) => cn(
                        'flex items-center gap-3 px-4 py-3 text-body-sm font-medium transition-colors border-l-4',
                        isActive
                          ? 'bg-primary/5 text-primary border-primary'
                          : 'text-text-secondary hover:bg-warm-50 hover:text-charcoal-900 border-transparent'
                      )}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          {/* Settings Content */}
          <div className="flex-1">
            <div className="bg-white rounded-xl border border-border p-6 lg:p-8">
              {children}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}