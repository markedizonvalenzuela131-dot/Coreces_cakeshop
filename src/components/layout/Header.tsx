// ============================================================================
// CorecesCake Bakery - Layout Components
// ============================================================================

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { Link, useLocation, NavLink, useNavigate } from 'react-router-dom';
import { clsx } from 'clsx';
import { Menu, X, Search, ShoppingCart, User, LogOut, Sun, Moon, ChevronDown, CheckCircle2 } from 'lucide-react';
import { Button, Avatar, DropdownMenu, Input, Modal, type DropdownItem } from '@/components/ui';
import { BrandLogo } from './BrandLogo';
import { useAuth } from '@/context';
import { useCart } from '@/context';
import { useUIStore } from '@/context';
import { formatCurrency } from '@/lib/utils';
import { productService } from '@/services/productService';
import type { ProductRecord } from '@/data/mockData.types';

// -----------------------------------------------------------------------------
// Header / Navbar
// -----------------------------------------------------------------------------

export function Header() {
  const navigate = useNavigate();
  const { user, role, isAuthenticated, logout } = useAuth();
  const { itemCount, lastAdded, dismissAddedItem } = useCart();
  const theme = useUIStore(state => state.theme);
  const toggleTheme = useUIStore(state => state.toggleTheme);
  const mobileMenuOpen = useUIStore(state => state.mobileMenuOpen);
  const setMobileMenuOpen = useUIStore(state => state.setMobileMenuOpen);
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchSuggestionsOpen, setSearchSuggestionsOpen] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState<ProductRecord[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLFormElement>(null);
  const mobileSearchRef = useRef<HTMLFormElement>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === 'dark' || (
    theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close transient search UI and mobile navigation on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
    setSearchSuggestionsOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  // Close user menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current?.contains(event.target as Node)) return;
      setUserMenuOpen(false);
    };
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  // Load a small list of available cakes when the inline search is opened or changed.
  useEffect(() => {
    if (!searchSuggestionsOpen) return;

    let isCurrentRequest = true;
    const timer = window.setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const response = await productService.getProducts({
          page: 1,
          pageSize: 5,
          search: searchQuery.trim() || undefined,
          availabilityStatus: 'Available',
        });
        if (isCurrentRequest) setSearchSuggestions(response.items as ProductRecord[]);
      } catch {
        if (isCurrentRequest) setSearchSuggestions([]);
      } finally {
        if (isCurrentRequest) setLoadingSuggestions(false);
      }
    }, searchQuery.trim() ? 180 : 0);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchSuggestionsOpen]);

  // Close suggestions when the user clicks outside either search form.
  useEffect(() => {
    const handleSearchOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      if (desktopSearchRef.current?.contains(target) || mobileSearchRef.current?.contains(target)) return;
      setSearchSuggestionsOpen(false);
    };
    document.addEventListener('mousedown', handleSearchOutsideClick);
    return () => document.removeEventListener('mousedown', handleSearchOutsideClick);
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      setSearchSuggestionsOpen(true);
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/catalog', label: 'Catalog' },
    { href: '/custom-cake', label: 'Custom Cake' },
    { href: '/orders', label: 'My Orders', auth: true },
    { href: '/favorites', label: 'Favorites', auth: true },
    { href: '/profile', label: 'Profile', auth: true },
  ];

  const adminLinks = [
    { href: '/admin', label: 'Dashboard' },
    { href: '/admin/products', label: 'Products' },
    { href: '/admin/orders', label: 'Orders' },
    { href: '/admin/categories', label: 'Categories' },
    { href: '/admin/pickup', label: 'Pickup Schedule' },
    { href: '/admin/analytics', label: 'Analytics' },
  ];

  const userMenuItems: DropdownItem[] = isAuthenticated ? [
    { label: 'My Account', value: 'account', icon: <User className="w-4 h-4" /> },
    ...(role === 'customer' ? [{ label: 'Custom Cake Status', value: 'custom-cake-status', icon: <CheckCircle2 className="w-4 h-4" /> }] : []),
    { divider: true },
    ...(role === 'admin' ? [{ label: 'Admin Dashboard', value: 'admin', icon: <ChevronDown className="w-4 h-4" /> }] : []),
    { label: 'Logout', value: 'logout', icon: <LogOut className="w-4 h-4" />, dangerous: true },
  ] : [
    { label: 'Login', value: 'login', icon: <User className="w-4 h-4" /> },
    { label: 'Register', value: 'register', icon: <User className="w-4 h-4" /> },
  ];

  const handleUserMenuSelect = (value: string) => {
    setUserMenuOpen(false);
    switch (value) {
      case 'account': navigate('/profile'); break;
      case 'custom-cake-status': navigate('/custom-cake/requests'); break;
      case 'admin': navigate('/admin'); break;
      case 'logout': logout(); break;
      case 'login': navigate('/login'); break;
      case 'register': navigate('/register'); break;
    }
  };

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    setSearchSuggestionsOpen(false);
    setSearchQuery('');
    navigate(`/catalog?search=${encodeURIComponent(query)}`);
  };

  return (
    <header className={clsx('sticky top-0 z-sticky transition-all duration-normal', scrolled ? 'shadow-card bg-white/95 backdrop-blur-sm' : 'bg-white')}>
      <nav className="container-page" aria-label="Main navigation">
        <div className="flex items-center justify-between h-16 lg:h-20 gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0" aria-label="CorecesCake Bakery Home">
            <BrandLogo className="h-10 w-10 shrink-0" />
            <span className="font-display font-semibold text-heading-lg text-charcoal-900 hidden sm:block">CorecesCake</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navLinks
              .filter(link => link.href !== '/profile' && (!link.auth || isAuthenticated))
              .map(link => (
                <NavLink
                  key={link.href}
                  to={link.href}
                  className={({ isActive }) => clsx(
                    'px-3 py-2 rounded-lg text-body-sm font-medium transition-colors',
                    isActive ? 'bg-primary-light text-primary dark:bg-primary/20 dark:text-primary' : 'text-text-secondary hover:text-text-primary hover:bg-warm-50 dark:hover:bg-surface-hover dark:hover:text-text-primary'
                  )}
                  end={link.href === '/'}
                >
                  {link.label}
                </NavLink>
              ))}
            {role === 'admin' && (
              <DropdownMenu
                items={adminLinks.map(l => ({ label: l.label, value: l.href }))}
                onSelect={(value) => navigate(value)}
                align="right"
                trigger={
                  <Button variant="ghost" size="sm" gap-1 className="px-3 py-2">
                    Admin
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                }
              />
            )}
          </div>

          {/* Search */}
          <div className="hidden md:flex min-w-0 flex-1 max-w-lg mx-2">
            <form ref={desktopSearchRef} onSubmit={handleSearchSubmit} className="relative w-full">
              <Input
                ref={desktopSearchInputRef}
                type="search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setSearchSuggestionsOpen(true);
                }}
                onFocus={() => setSearchSuggestionsOpen(true)}
                placeholder="Search cakes..."
                aria-label="Search cakes"
                leftIcon={<Search className="w-5 h-5 shrink-0 text-text-muted" />}
                className="w-full"
              />
              {searchSuggestionsOpen && (searchSuggestions.length > 0 || loadingSuggestions) && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg overflow-hidden">
                  {loadingSuggestions ? (
                    <div className="p-4 text-center text-text-muted">
                      <svg className="animate-spin h-5 w-5 mx-auto text-primary" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                    </div>
                  ) : searchSuggestions.length > 0 ? (
                    <ul className="divide-y divide-border max-h-60 overflow-y-auto" role="listbox">
                      {searchSuggestions.map((product) => (
                        <li key={product.productId} role="option">
                          <button
                            type="button"
                            className="w-full flex items-center gap-3 px-3 py-2 hover:bg-warm-50 dark:hover:bg-surface-hover transition-colors text-left"
                            onClick={() => {
                              setSearchSuggestionsOpen(false);
                              navigate(`/product/${product.productId}`);
                            }}
                          >
                            <img
                              src={product.imageReference || '/placeholder-cake.svg'}
                              alt=""
                              className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-charcoal-900 truncate">{product.productName}</p>
                              <p className="text-body-sm text-text-muted truncate">{product.categoryName}</p>
                              <p className="text-body-sm font-semibold text-primary">{formatCurrency(product.price || 0)}</p>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-4 text-center text-text-muted text-body-sm">No cakes found</div>
                  )}
                </div>
              )}
            </form>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
              aria-pressed={isDark}
              title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            >
              {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>

            {/* Cart */}
            <Link
              to="/cart"
              className="relative inline-flex rounded-lg p-2.5 text-text-secondary hover:bg-warm-100 dark:hover:bg-surface-hover"
              aria-label={`Shopping cart${itemCount > 0 ? ` with ${itemCount} items` : ''}`}
            >
              <ShoppingCart className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 badge badge-error badge-sm">{itemCount > 99 ? '99+' : itemCount}</span>
              )}
            </Link>

            {/* User Menu / Auth */}
            {isAuthenticated ? (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-warm-100 dark:hover:bg-surface-hover transition-colors"
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                  aria-controls="account-menu"
                >
                  <Avatar src={user?.avatar} name={user?.name || 'User'} size="sm" />
                  <span className="hidden sm:block shrink-0 whitespace-nowrap text-body-sm font-medium text-text-primary">{user?.name}</span>
                  <ChevronDown className={clsx('w-4 h-4 text-text-muted transition-transform', userMenuOpen && 'rotate-180')} />
                </button>
                {userMenuOpen && (
                  <div
                    id="account-menu"
                    className="dropdown-menu"
                    role="menu"
                    aria-orientation="vertical"
                  >
                    {userMenuItems.map((item, index) => {
                      if ('divider' in item) {
                        return <div key={`divider-${index}`} className="dropdown-divider" role="separator" />;
                      }

                      return (
                        <button
                          key={item.value}
                          type="button"
                          role="menuitem"
                          disabled={item.disabled}
                          onClick={() => handleUserMenuSelect(item.value)}
                          className={clsx(
                            'dropdown-item w-full',
                            item.dangerous && 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-50/20',
                            item.disabled && 'opacity-50 cursor-not-allowed',
                            item.className
                          )}
                          aria-disabled={item.disabled}
                        >
                          {item.icon && <span className="flex-shrink-0 w-5 h-5">{item.icon}</span>}
                          <span className="flex-1">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                  Login
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  Sign Up
                </Button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div id="mobile-menu" className="lg:hidden py-4 border-t border-border animate-slide-down">
            <div className="flex flex-col gap-2">
              {navLinks
                .filter(link => !link.auth || isAuthenticated)
                .map(link => (
                  <NavLink
                    key={link.href}
                    to={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => clsx(
                      'px-3 py-2 rounded-lg text-body font-medium',
                      isActive ? 'bg-primary-light text-primary dark:bg-primary/20 dark:text-primary' : 'text-text-secondary hover:bg-warm-50 dark:hover:bg-surface-hover'
                    )}
                    end={link.href === '/'}
                  >
                    {link.label}
                  </NavLink>
                ))}
              {role === 'admin' && (
                <div className="pt-2 border-t border-border">
                  <p className="px-3 py-2 text-caption font-medium text-text-muted uppercase">Admin</p>
                  {adminLinks.map(link => (
                    <NavLink
                      key={link.href}
                      to={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-6 py-2 text-body text-text-secondary hover:bg-warm-50 dark:hover:bg-surface-hover"
                    >
                      {link.label}
                    </NavLink>
                  ))}
                </div>
              )}
              <div className="pt-4 border-t border-border flex items-center gap-2">
                <Button variant="outline" className="flex-1" onClick={() => { setMobileSearchOpen(true); setMobileMenuOpen(false); }}>
                  <Search className="w-5 h-5 mr-2" /> Search
                </Button>
              </div>
              {mobileSearchOpen ? (
                <div className="pt-4 border-t border-border animate-slide-down">
                  <form ref={mobileSearchRef} onSubmit={handleSearchSubmit} className="relative space-y-2">
                    <Input
                      ref={mobileSearchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(event) => {
                        setSearchQuery(event.target.value);
                        setSearchSuggestionsOpen(true);
                      }}
                      onFocus={() => setSearchSuggestionsOpen(true)}
                      placeholder="Search cakes..."
                      aria-label="Search cakes"
                      leftIcon={<Search className="w-5 h-5 shrink-0 text-text-muted" />}
                      className="w-full"
                    />
                    {searchSuggestionsOpen && (searchSuggestions.length > 0 || loadingSuggestions) && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-border rounded-lg shadow-lg overflow-hidden">
                        {loadingSuggestions ? (
                          <div className="p-4 text-center text-text-muted">
                            <svg className="animate-spin h-5 w-5 mx-auto text-primary" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                          </div>
                        ) : searchSuggestions.length > 0 ? (
                          <ul className="divide-y divide-border max-h-60 overflow-y-auto" role="listbox">
                            {searchSuggestions.map((product) => (
                              <li key={product.productId} role="option">
                                <button
                                  type="button"
                                  className="w-full flex items-center gap-3 px-3 py-2 hover:bg-warm-50 dark:hover:bg-surface-hover transition-colors text-left"
                                  onClick={() => {
                                    setSearchSuggestionsOpen(false);
                                    setMobileSearchOpen(false);
                                    navigate(`/product/${product.productId}`);
                                  }}
                                >
                                  <img
                                    src={product.imageReference || '/placeholder-cake.svg'}
                                    alt=""
                                    className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p className="font-medium text-charcoal-900 truncate">{product.productName}</p>
                                    <p className="text-body-sm text-text-muted truncate">{product.categoryName}</p>
                                    <p className="text-body-sm font-semibold text-primary">{formatCurrency(product.price || 0)}</p>
                                  </div>
                                </button>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="p-4 text-center text-text-muted text-body-sm">No cakes found</div>
                        )}
                      </div>
                    )}
                  </form>
                </div>
              ) : (
                <>
                  {isAuthenticated ? (
                    <div className="pt-2 border-t border-border">
                      <Button variant="outline" className="w-full justify-start" onClick={() => { logout(); setMobileMenuOpen(false); }}>
                        <LogOut className="w-5 h-5 mr-2" /> Logout
                      </Button>
                    </div>
                  ) : (
                    <div className="pt-2 border-t border-border flex flex-col gap-2">
                      <Button variant="outline" className="w-full" onClick={() => { navigate('/login'); setMobileMenuOpen(false); }}>
                        Login
                      </Button>
                      <Button className="w-full" onClick={() => { navigate('/register'); setMobileMenuOpen(false); }}>
                        Sign Up
                      </Button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </nav>
      <Modal
        isOpen={Boolean(lastAdded)}
        onClose={dismissAddedItem}
        title="Added to your cart"
        size="sm"
      >
        {lastAdded && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              <img
                src={lastAdded.product.imageReference || '/placeholder-cake.svg'}
                alt=""
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium text-charcoal-900">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  {lastAdded.product.productName}
                </p>
                <p className="mt-1 text-body-sm text-text-muted">
                  Quantity: {lastAdded.quantity} · {formatCurrency(lastAdded.product.price * lastAdded.quantity)}
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={dismissAddedItem}>
                Continue shopping
              </Button>
              <Button className="flex-1" onClick={() => { dismissAddedItem(); navigate('/cart'); }}>
                View cart ({itemCount})
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </header>
  );
}
