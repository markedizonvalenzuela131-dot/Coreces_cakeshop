// ============================================================================
// CorecesCake Admin - Sidebar Component
// ============================================================================

import React from 'react';
import { Link, useLocation, NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  FileText,
  Users,
  Tag,
  Box,
  Truck,
  CreditCard,
  Megaphone,
  BarChart3,
  Settings,
  ChevronRight,
  ChevronDown,
  Cake,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/utils';
import { Button } from '@/components/ui';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  children?: NavItem[];
  roles?: ('admin' | 'manager' | 'staff')[];
}

const navigation: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/admin/dashboard',
    icon: <LayoutDashboard className="w-5 h-5" />,
  },
  {
    label: 'Products',
    href: '/admin/products',
    icon: <Package className="w-5 h-5" />,
    children: [
      { label: 'All Products', href: '/admin/products', icon: <Package className="w-4 h-4" /> },
      { label: 'Categories', href: '/admin/categories', icon: <Tag className="w-4 h-4" /> },
      { label: 'Inventory', href: '/admin/inventory', icon: <Box className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Orders',
    href: '/admin/orders',
    icon: <ShoppingCart className="w-5 h-5" />,
    children: [
      { label: 'All Orders', href: '/admin/orders', icon: <ShoppingCart className="w-4 h-4" /> },
      { label: 'Custom Requests', href: '/admin/custom-requests', icon: <FileText className="w-4 h-4" /> },
    ],
  },
  {
    label: 'Customers',
    href: '/admin/customers',
    icon: <Users className="w-5 h-5" />,
  },
  {
    label: 'Pickup & Delivery',
    href: '/admin/pickup',
    icon: <Truck className="w-5 h-5" />,
  },
  {
    label: 'Payments',
    href: '/admin/payments',
    icon: <CreditCard className="w-5 h-5" />,
  },
  {
    label: 'Promotions',
    href: '/admin/promotions',
    icon: <Megaphone className="w-5 h-5" />,
  },
  {
    label: 'Analytics',
    href: '/admin/analytics',
    icon: <BarChart3 className="w-5 h-5" />,
  },
  {
    label: 'Settings',
    href: '/admin/settings',
    icon: <Settings className="w-5 h-5" />,
  },
];

interface SidebarProps {
  collapsed?: boolean;
  mobileOpen?: boolean;
  onToggle?: () => void;
  className?: string;
  userRole?: 'admin' | 'manager' | 'staff';
}

export function Sidebar({ collapsed = false, mobileOpen = false, onToggle, className = '', userRole = 'admin' }: SidebarProps) {
  const location = useLocation();
  const [expandedItems, setExpandedItems] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    const activeParent = navigation.find(item =>
      item.children?.some(child =>
        location.pathname === child.href || location.pathname.startsWith(`${child.href}/`)
      )
    );
    if (activeParent) {
      setExpandedItems(current => ({ ...current, [activeParent.href]: true }));
    }
  }, [location.pathname]);

  const filterItems = (items: NavItem[]) =>
    items.filter(item => !item.roles || item.roles.includes(userRole));

  const visibleItems = filterItems(navigation);

  const isActive = (href: string) => location.pathname === href || location.pathname.startsWith(href + '/');

  const hasActiveChild = (item: NavItem) =>
    item.children?.some(child => isActive(child.href)) ?? false;

  const RenderIcon = ({ icon, size = 5 }: { icon: React.ReactNode; size?: number }) => {
    if (React.isValidElement(icon)) {
      return React.cloneElement(icon as React.ReactElement, { className: `w-${size} h-${size}` });
    }
    return icon;
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={cn(
          'fixed inset-0 bg-black/50 z-40 lg:hidden transition-opacity',
          mobileOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
        onClick={onToggle}
        aria-hidden={!mobileOpen}
      />

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed lg:sticky top-0 left-0 z-50 h-screen flex-shrink-0 bg-white border-r border-border flex flex-col transition-all duration-300 ease-in-out',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          collapsed ? 'lg:w-16 w-64' : 'w-64',
          className
        )}
        aria-label="Admin navigation"
      >
        {/* Header */}
        <div className={cn('flex items-center justify-between h-16 px-4 border-b border-border', collapsed && 'justify-center')}>
          {!collapsed && (
            <Link to="/admin" className="flex items-center gap-2 overflow-hidden" aria-label="CorecesCake Admin">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <Cake className="w-5 h-5 text-white" />
              </div>
              <span className="text-heading-md font-display font-medium text-charcoal-900 truncate">CorecesCake</span>
            </Link>
          )}
          {collapsed && (
            <Link to="/admin" className="flex items-center justify-center" aria-label="CorecesCake Admin">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Cake className="w-5 h-5 text-white" />
              </div>
            </Link>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <X className="w-5 h-5" />}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {visibleItems.map((item, index) => {
            const active = isActive(item.href) || hasActiveChild(item);
            const hasChildren = Boolean(item.children?.length);
            const isOpen = expandedItems[item.href] ?? (active && hasChildren);

            const childItems = item.children ? filterItems(item.children) : [];

            return (
              <div key={index}>
                {hasChildren ? (
                  <div className="group">
                    <button
                      onClick={() => setExpandedItems(current => ({
                        ...current,
                        [item.href]: !(current[item.href] ?? (active && hasChildren)),
                      }))}
                      className={cn(
                        'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-body-sm font-medium transition-all',
                        active
                          ? 'bg-primary-light text-primary dark:bg-primary/20 dark:text-primary'
                          : 'text-text-secondary hover:bg-warm-50 hover:text-charcoal-900 dark:hover:bg-surface-hover dark:hover:text-text-primary'
                      )}
                      aria-expanded={isOpen}
                      aria-controls={`sidebar-submenu-${index}`}
                    >
                      <RenderIcon icon={item.icon} />
                      {!collapsed && <span className="flex-1 text-left">{item.label}</span>}
                      {!collapsed && (
                        <ChevronDown
                          className={cn(
                            'w-4 h-4 text-text-muted transition-transform',
                            isOpen && 'rotate-180'
                          )}
                        />
                      )}
                      {item.badge && !collapsed && (
                        <span className="ml-auto px-2 py-0.5 text-body-xs font-medium bg-primary/10 text-primary rounded-full">
                          {item.badge}
                        </span>
                      )}
                    </button>

                    {!collapsed && (
                      <ul
                        id={`sidebar-submenu-${index}`}
                        role="list"
                        className={cn(
                          'mt-1 ml-8 space-y-1 overflow-hidden transition-all duration-200',
                          isOpen ? 'max-h-64 opacity-100' : 'max-h-0 opacity-0'
                        )}
                      >
                        {childItems.map((child, childIndex) => (
                          <li key={childIndex}>
                            <NavLink
                              to={child.href}
                              className={({ isActive: childActive }) => cn(
                                'flex items-center gap-3 px-3 py-2 rounded-lg text-body-sm transition-colors',
                                childActive
                                  ? 'bg-primary-light text-primary font-medium dark:bg-primary/20 dark:text-primary'
                                  : 'text-text-secondary hover:bg-warm-50 hover:text-charcoal-900 dark:hover:bg-surface-hover dark:hover:text-text-primary'
                              )}
                            >
                              <RenderIcon icon={child.icon} size={4} />
                              <span>{child.label}</span>
                            </NavLink>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <NavLink
                    to={item.href}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 px-3 py-2.5 rounded-lg text-body-sm font-medium transition-all',
                      isActive
                        ? 'bg-primary-light text-primary dark:bg-primary/20 dark:text-primary'
                        : 'text-text-secondary hover:bg-warm-50 hover:text-charcoal-900 dark:hover:bg-surface-hover dark:hover:text-text-primary'
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <RenderIcon icon={item.icon} />
                    {!collapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
                    {item.badge && !collapsed && (
                      <span className="ml-auto px-2 py-0.5 text-body-xs font-medium bg-primary/10 text-primary rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                )}
              </div>
            );
          })}
        </nav>

      </aside>
    </>
  );
}

// Mobile sidebar trigger button
export function SidebarTrigger({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="lg:hidden"
      onClick={onClick}
      aria-label="Open navigation menu"
    >
      <Menu className="w-5 h-5" />
    </Button>
  );
}