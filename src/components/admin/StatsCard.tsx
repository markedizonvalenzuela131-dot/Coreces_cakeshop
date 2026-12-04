// ============================================================================
// CorecesCake Admin - StatsCard Component
// ============================================================================

import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/utils';

interface StatsCardProps {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  iconColor?: string;
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'error';
}

export function StatsCard({
  title,
  value,
  change,
  changeLabel = 'vs last month',
  icon,
  iconBg = 'bg-primary-light',
  iconColor = 'text-primary',
  variant = 'default',
}: StatsCardProps) {
  const variantClasses = {
    default: 'border-border bg-white',
    primary: 'border-primary/20 bg-primary/5',
    success: 'border-emerald-500/20 bg-emerald-500/5',
    warning: 'border-warm-500/20 bg-warm-500/5',
    error: 'border-rose-500/20 bg-rose-500/5',
  };

  const getChangeColor = (change?: number) => {
    if (change === undefined || change === 0) return 'text-text-muted';
    return change > 0 ? 'text-emerald-600' : 'text-rose-600';
  };

  const getChangeIcon = (change?: number) => {
    if (change === undefined || change === 0) return <Minus className="w-3 h-3" />;
    return change > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />;
  };

  return (
    <div className={cn('rounded-xl border p-6 transition-all hover:shadow-md', variantClasses[variant])}>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-body-sm font-medium text-text-secondary">{title}</p>
          <p className="mt-2 text-display-sm font-display font-medium text-charcoal-900 truncate">
            {value}
          </p>
          {change !== undefined && (
            <div className="mt-3 flex items-center gap-1.5">
              <span className={cn('text-body-xs font-medium', getChangeColor(change))}>
                {getChangeIcon(change)}
                {Math.abs(change)}%
              </span>
              <span className="text-body-xs text-text-muted">{changeLabel}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={cn('flex-shrink-0 ml-4 w-12 h-12 rounded-xl flex items-center justify-center', iconBg)}>
            <span className={cn(iconColor)}>{icon}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Pre-configured stat cards for common use cases
interface PreconfiguredStatsCardProps {
  value: string | number;
  change?: number;
}

export const RevenueStatsCard = ({ value, change }: PreconfiguredStatsCardProps) => (
  <StatsCard
    title="Total Revenue"
    value={value}
    change={change}
    icon={
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    }
    iconBg="bg-emerald-100"
    iconColor="text-emerald-600"
  />
);

export const OrdersStatsCard = ({ value, change }: PreconfiguredStatsCardProps) => (
  <StatsCard
    title="Total Orders"
    value={value}
    change={change}
    icon={
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4m8 0v10m0-10h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4a2 2 0 012-2h2" />
      </svg>
    }
    iconBg="bg-primary-light"
    iconColor="text-primary"
  />
);

export const CustomersStatsCard = ({ value, change }: PreconfiguredStatsCardProps) => (
  <StatsCard
    title="Active Customers"
    value={value}
    change={change}
    icon={
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    }
    iconBg="bg-warm-100"
    iconColor="text-warm-600"
  />
);

export const ConversionStatsCard = ({ value, change }: PreconfiguredStatsCardProps) => (
  <StatsCard
    title="Conversion Rate"
    value={value}
    change={change}
    icon={
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    }
    iconBg="bg-purple-100"
    iconColor="text-purple-600"
  />
);