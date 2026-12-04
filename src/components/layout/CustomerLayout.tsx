// ============================================================================
// CorecesCake - Customer Layout Component
// ============================================================================

import React, { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { cn } from '@/utils';

interface CustomerLayoutProps {
  children?: ReactNode;
  hideHeader?: boolean;
  hideFooter?: boolean;
  className?: string;
}

export function CustomerLayout({
  children,
  hideHeader = false,
  hideFooter = false,
  className = '',
}: CustomerLayoutProps) {
  return (
    <div className={cn('min-h-screen bg-warm-50 flex flex-col', className)}>
      {!hideHeader && <Header />}
      <main className="flex-1 w-full">
        {children ?? <Outlet />}
      </main>
      {!hideFooter && <Footer variant="customer" />}
    </div>
  );
}

// Layout for pages that need a container
export function CustomerPageLayout({
  children,
  className = '',
  fullWidth = false,
}: {
  children: ReactNode;
  className?: string;
  fullWidth?: boolean;
}) {
  return (
    <div className={cn('w-full', fullWidth ? '' : 'container-page', 'py-8', className)}>
      {children}
    </div>
  );
}

// Layout for auth pages (login, register, etc.)
export function AuthLayout({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('min-h-screen bg-warm-50 flex items-center justify-center py-12 px-4', className)}>
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl border border-border shadow-sm p-8">
          {children}
        </div>
        <p className="text-center text-body-sm text-text-muted mt-6">
          © {new Date().getFullYear()} CorecesCake. All rights reserved.
        </p>
      </div>
    </div>
  );
}

// Layout for checkout flow
export function CheckoutLayout({
  children,
  className = '',
  step,
  totalSteps,
}: {
  children: ReactNode;
  className?: string;
  step?: number;
  totalSteps?: number;
}) {
  return (
    <div className={cn('min-h-screen bg-warm-50', className)}>
      <Header />
      <main className="container-page py-8">
        {step && totalSteps && (
          <div className="mb-8" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={totalSteps}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-body-sm font-medium text-charcoal-900">Step {step} of {totalSteps}</span>
              <span className="text-body-sm text-text-muted">{Math.round((step / totalSteps) * 100)}%</span>
            </div>
            <div className="h-2 bg-charcoal-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${(step / totalSteps) * 100}%` }}
              />
            </div>
          </div>
        )}
        <div className="bg-white rounded-2xl border border-border shadow-sm overflow-hidden">
          {children}
        </div>
      </main>
      <Footer variant="customer" />
    </div>
  );
}