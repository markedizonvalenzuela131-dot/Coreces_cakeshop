// ============================================================================
// CorecesCake Admin - FilterPanel Component
// ============================================================================

import React, { useState, useEffect } from 'react';
import { X, ChevronDown, Calendar, Search, Tag, MoreHorizontal } from 'lucide-react';
import { Button, Input, Select, Checkbox, MultiSelectDropdown } from '@/components/ui';
import { cn } from '@/utils';

export interface FilterOption {
  value: string;
  label: string;
  count?: number;
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'text' | 'select' | 'multiSelect' | 'dateRange' | 'numberRange' | 'boolean';
  placeholder?: string;
  options?: FilterOption[];
  operators?: ('equals' | 'notEquals' | 'contains' | 'startsWith' | 'endsWith' | 'gt' | 'gte' | 'lt' | 'lte' | 'between')[];
  defaultOperator?: string;
}

export interface FilterValue {
  key: string;
  operator?: string;
  value: unknown;
  valueTo?: unknown;
}

export interface FilterPanelProps {
  filters: FilterConfig[];
  values: FilterValue[];
  onChange: (values: FilterValue[]) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
  activeFilterCount: number;
  className?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  loading?: boolean;
}

function TextFilter({ config, value, onChange, onClear }: { config: FilterConfig; value?: FilterValue; onChange: (val: FilterValue) => void; onClear: () => void }) {
  const [inputValue, setInputValue] = useState(value?.value as string ?? '');
  const operator = value?.operator ?? 'contains';

  useEffect(() => {
    setInputValue((value?.value as string) ?? '');
  }, [value?.value, value?.valueTo]);

  const handleChange = (val: string) => {
    setInputValue(val);
    onChange({ key: config.key, operator, value: val });
  };

  return (
    <div className="space-y-2">
      <label className="label">{config.label}</label>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
        <input
          type="text"
          placeholder={config.placeholder ?? 'Search...'}
          value={inputValue}
          onChange={e => handleChange(e.target.value)}
          className="w-full pl-10 pr-4 py-2 text-body-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
        />
      </div>
      {inputValue && (
        <Button variant="ghost" size="sm" className="w-full justify-start text-error" onClick={onClear}>
          <X className="w-3.5 h-3.5 mr-1.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

function SelectFilter({ config, value, onChange, onClear }: { config: FilterConfig; value?: FilterValue; onChange: (val: FilterValue) => void; onClear: () => void }) {
  const selectedValue = (value?.value as string) ?? '';
  const isMulti = config.type === 'multiSelect';
  const selectedValues = isMulti ? (value?.value as string[]) ?? [] : [selectedValue].filter(Boolean);

  const handleChange = (val: string | string[]) => {
    if (isMulti) {
      onChange({ key: config.key, operator: 'in', value: val });
    } else {
      onChange({ key: config.key, operator: 'equals', value: val });
    }
  };

  const handleClear = () => {
    onChange({ key: config.key, operator: isMulti ? 'in' : 'equals', value: isMulti ? [] : '' });
  };

  if (isMulti) {
    return (
      <div className="space-y-2">
        <label className="label">{config.label}</label>
        <MultiSelectDropdown
          values={selectedValues}
          options={config.options ?? []}
          placeholder={config.placeholder ?? 'Select multiple'}
          onChange={handleChange as (values: string[]) => void}
        />
        {selectedValues.length > 0 && (
          <Button variant="ghost" size="sm" className="w-full justify-start text-error" onClick={handleClear}>
            <X className="w-3.5 h-3.5 mr-1.5" />
            Clear
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="label">{config.label}</label>
      <Select
        value={selectedValue}
        onValueChange={handleChange as (val: string) => void}
        options={config.options ?? []}
        placeholder={config.placeholder ?? 'Select...'}
      />
      {selectedValue && (
        <Button variant="ghost" size="sm" className="w-full justify-start text-error" onClick={handleClear}>
          <X className="w-3.5 h-3.5 mr-1.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

function DateRangeFilter({ config, value, onChange, onClear }: { config: FilterConfig; value?: FilterValue; onChange: (val: FilterValue) => void; onClear: () => void }) {
  const [fromDate, setFromDate] = useState(typeof value?.value === 'string' ? value.value : '');
  const [toDate, setToDate] = useState(typeof value?.valueTo === 'string' ? value.valueTo : '');

  useEffect(() => {
    setFromDate(typeof value?.value === 'string' ? value.value : '');
    setToDate(typeof value?.valueTo === 'string' ? value.valueTo : '');
  }, [value?.value, value?.valueTo]);

  const handleChange = (nextFromDate: string, nextToDate: string) => {
    setFromDate(nextFromDate);
    setToDate(nextToDate);
    const hasFrom = nextFromDate.trim() !== '';
    const hasTo = nextToDate.trim() !== '';
    if (hasFrom || hasTo) {
      onChange({ key: config.key, operator: 'between', value: nextFromDate, valueTo: nextToDate });
    } else {
      onChange({ key: config.key, operator: 'between', value: '', valueTo: '' });
    }
  };

  return (
    <div className="space-y-2">
      <label className="label">{config.label}</label>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <span className="label text-body-xs">From</span>
          <Input
            type="date"
            value={fromDate}
            onChange={e => handleChange(e.target.value, toDate)}
            placeholder="Start date"
            className="w-full"
          />
        </div>
        <div>
          <span className="label text-body-xs">To</span>
          <Input
            type="date"
            value={toDate}
            onChange={e => handleChange(fromDate, e.target.value)}
            placeholder="End date"
            className="w-full"
          />
        </div>
      </div>
      {(fromDate || toDate) && (
        <Button variant="ghost" size="sm" className="w-full justify-start text-error" onClick={onClear}>
          <X className="w-3.5 h-3.5 mr-1.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

function NumberRangeFilter({ config, value, onChange, onClear }: { config: FilterConfig; value?: FilterValue; onChange: (val: FilterValue) => void; onClear: () => void }) {
  const [minValue, setMinValue] = useState(String(value?.value ?? ''));
  const [maxValue, setMaxValue] = useState(String(value?.valueTo ?? ''));

  useEffect(() => {
    setMinValue(String(value?.value ?? ''));
    setMaxValue(String(value?.valueTo ?? ''));
  }, [value?.value, value?.valueTo]);

  const handleChange = (nextMinValue: string, nextMaxValue: string) => {
    setMinValue(nextMinValue);
    setMaxValue(nextMaxValue);
    const hasMin = nextMinValue.trim() !== '';
    const hasMax = nextMaxValue.trim() !== '';
    const minNumber = Number(nextMinValue);
    const maxNumber = Number(nextMaxValue);
    if (hasMin || hasMax) {
      onChange({
        key: config.key,
        operator: 'between',
        value: hasMin && Number.isFinite(minNumber) ? minNumber : undefined,
        valueTo: hasMax && Number.isFinite(maxNumber) ? maxNumber : undefined,
      });
    } else {
      onChange({ key: config.key, operator: 'between', value: undefined, valueTo: undefined });
    }
  };

  return (
    <div className="space-y-2">
      <label className="label">{config.label}</label>
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="number"
          placeholder="Min"
          value={minValue}
          onChange={e => handleChange(e.target.value, maxValue)}
          className="w-full"
        />
        <Input
          type="number"
          placeholder="Max"
          value={maxValue}
          onChange={e => handleChange(minValue, e.target.value)}
          className="w-full"
        />
      </div>
      {(minValue || maxValue) && (
        <Button variant="ghost" size="sm" className="w-full justify-start text-error" onClick={onClear}>
          <X className="w-3.5 h-3.5 mr-1.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

function BooleanFilter({ config, value, onChange, onClear }: { config: FilterConfig; value?: FilterValue; onChange: (val: FilterValue) => void; onClear: () => void }) {
  const checked = value?.value as boolean ?? false;
  const indeterminate = value?.value === null || value?.value === undefined;

  const handleChange = (val: boolean) => {
    onChange({ key: config.key, operator: 'equals', value: val });
  };

  return (
    <div className="space-y-2">
      <label className="label">{config.label}</label>
      <div className="flex items-center gap-2">
        <Checkbox
          checked={checked}
          indeterminate={indeterminate}
          onChange={handleChange}
          className="w-4 h-4"
        />
        <span className="text-body-sm text-text-secondary">Yes</span>
      </div>
      {!indeterminate && (
        <Button variant="ghost" size="sm" className="w-full justify-start text-error" onClick={onClear}>
          <X className="w-3.5 h-3.5 mr-1.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

function FilterField({ config, value, onChange, onClear }: { config: FilterConfig; value?: FilterValue; onChange: (val: FilterValue) => void; onClear: () => void }) {
  switch (config.type) {
    case 'text':
      return <TextFilter config={config} value={value} onChange={onChange} onClear={onClear} />;
    case 'select':
    case 'multiSelect':
      return <SelectFilter config={config} value={value} onChange={onChange} onClear={onClear} />;
    case 'dateRange':
      return <DateRangeFilter config={config} value={value} onChange={onChange} onClear={onClear} />;
    case 'numberRange':
      return <NumberRangeFilter config={config} value={value} onChange={onChange} onClear={onClear} />;
    case 'boolean':
      return <BooleanFilter config={config} value={value} onChange={onChange} onClear={onClear} />;
    default:
      return <TextFilter config={config} value={value} onChange={onChange} onClear={onClear} />;
  }
}

export function FilterPanel({
  filters,
  values,
  onChange,
  onClear,
  hasActiveFilters,
  activeFilterCount,
  className = '',
  collapsible = true,
  defaultExpanded = true,
  loading = false,
}: FilterPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [mobileOpen, setMobileOpen] = useState(false);

  const getValue = (key: string) => values.find(v => v.key === key);

  const handleFilterChange = (val: FilterValue) => {
    const newValues = values.filter(v => v.key !== val.key);
    if (val.value !== '' && val.value !== undefined && val.value !== null && !(Array.isArray(val.value) && val.value.length === 0)) {
      newValues.push(val);
    }
    onChange(newValues);
  };

  const handleClearFilter = (key: string) => {
    const newValues = values.filter(v => v.key !== key);
    onChange(newValues);
  };

  if (!expanded && collapsible) {
    return (
      <Button
        variant="outline"
        className={cn('w-full justify-between', className)}
        onClick={() => setExpanded(true)}
      >
        <div className="flex items-center gap-2">
          <MoreHorizontal className="w-4 h-4" />
          Filters
        </div>
        {hasActiveFilters && (
          <span className="px-2 py-0.5 text-body-xs font-medium bg-primary text-white rounded-full">
            {activeFilterCount}
          </span>
        )}
      </Button>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {(collapsible || mobileOpen) && (
        <div className="flex items-center justify-between">
          <h3 className="text-heading-sm font-medium text-charcoal-900">Filters</h3>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={onClear}>
                <X className="w-3.5 h-3.5 mr-1.5" />
                Clear All
              </Button>
            )}
            {collapsible && (
              <Button variant="ghost" size="sm" onClick={() => setExpanded(false)}>
                <ChevronDown className="w-4 h-4 rotate-180" />
              </Button>
            )}
          </div>
        </div>
      )}

      <div className={cn('space-y-4', !expanded && collapsible && 'hidden')}>
        {filters.map(filter => {
          const value = getValue(filter.key);
          const isActive = value && (
            (filter.type === 'multiSelect' && Array.isArray(value.value) && value.value.length > 0) ||
            (filter.type !== 'multiSelect' && value.value !== '' && value.value !== undefined && value.value !== null)
          );

          return (
            <div
              key={filter.key}
              className={cn('p-4 rounded-xl border transition-all', isActive ? 'border-primary/30 bg-primary/5' : 'border-border bg-white')}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  {filter.type === 'dateRange' && <Calendar className="w-4 h-4 text-text-muted" />}
                  {filter.type === 'select' && <Tag className="w-4 h-4 text-text-muted" />}
                  {filter.type === 'text' && <Search className="w-4 h-4 text-text-muted" />}
                  <label className="label mb-0">{filter.label}</label>
                </div>
                {isActive && (
                  <Button variant="ghost" size="sm" className="text-error p-1" onClick={() => handleClearFilter(filter.key)}>
                    <X className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
              <FilterField
                config={filter}
                value={value}
                onChange={handleFilterChange}
                onClear={() => handleClearFilter(filter.key)}
              />
            </div>
          );
        })}

      </div>
    </div>
  );
}

// Mobile filter drawer
export function MobileFilterDrawer({
  isOpen,
  onClose,
  filters,
  values,
  onChange,
  onClear,
  hasActiveFilters,
  activeFilterCount,
  loading = false,
}: FilterPanelProps & { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} aria-hidden="true" />
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-white shadow-xl lg:hidden overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-border p-4 flex items-center justify-between">
          <h2 className="text-heading-md font-medium text-charcoal-900">Filters</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
        <div className="p-4">
          <FilterPanel
            filters={filters}
            values={values}
            onChange={onChange}
            onClear={onClear}
            hasActiveFilters={hasActiveFilters}
            activeFilterCount={activeFilterCount}
            collapsible={false}
            loading={loading}
          />
          <div className="sticky bottom-0 border-t border-border bg-white p-4">
            <Button className="w-full" onClick={onClose}>Done</Button>
          </div>
        </div>
      </div>
    </>
  );
}

// Pre-built filter configs for common admin use cases
export const commonFilters = {
  products: [
    { key: 'search', label: 'Search', type: 'text' as const, placeholder: 'Search products...' },
    { key: 'category', label: 'Category', type: 'select' as const, placeholder: 'All categories', options: [] },
    { key: 'status', label: 'Status', type: 'select' as const, placeholder: 'All statuses', options: [
      { value: 'Available', label: 'Available' },
      { value: 'Limited', label: 'Limited' },
      { value: 'Unavailable', label: 'Unavailable' },
    ]},
    { key: 'priceRange', label: 'Price Range', type: 'numberRange' as const },
    { key: 'createdAt', label: 'Created Date', type: 'dateRange' as const },
  ] as FilterConfig[],

  orders: [
    { key: 'search', label: 'Search', type: 'text' as const, placeholder: 'Order ID, customer...' },
    { key: 'status', label: 'Status', type: 'select' as const, placeholder: 'All statuses', options: [
      { value: 'pending', label: 'Pending' },
      { value: 'confirmed', label: 'Confirmed' },
      { value: 'preparing', label: 'Preparing' },
      { value: 'ready', label: 'Ready for Pickup' },
      { value: 'completed', label: 'Completed' },
      { value: 'cancelled', label: 'Cancelled' },
    ]},
    { key: 'paymentStatus', label: 'Payment', type: 'select' as const, placeholder: 'All', options: [
      { value: 'pending', label: 'Pending' },
      { value: 'paid', label: 'Paid' },
      { value: 'failed', label: 'Failed' },
      { value: 'refunded', label: 'Refunded' },
    ]},
    { key: 'dateRange', label: 'Order Date', type: 'dateRange' as const },
    { key: 'amountRange', label: 'Amount Range', type: 'numberRange' as const },
  ] as FilterConfig[],

  customers: [
    { key: 'search', label: 'Search', type: 'text' as const, placeholder: 'Name, email, phone...' },
    { key: 'status', label: 'Status', type: 'select' as const, placeholder: 'All statuses', options: [
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
      { value: 'blocked', label: 'Blocked' },
    ]},
    { key: 'dateRange', label: 'Joined Date', type: 'dateRange' as const },
    { key: 'orderCount', label: 'Order Count', type: 'numberRange' as const },
    { key: 'totalSpent', label: 'Total Spent', type: 'numberRange' as const },
  ] as FilterConfig[],
};