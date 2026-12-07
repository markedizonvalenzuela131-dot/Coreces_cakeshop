// ============================================================================
// CorecesCake Admin - DataTable Component
// ============================================================================

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronUp, ChevronDown, Search, MoreHorizontal, Check, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/utils';

export interface Column<T> {
  key: keyof T | string;
  header: string;
  accessor?: (row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  render?: (value: unknown, row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  searchable?: boolean;
  searchPlaceholder?: string;
  searchKeys?: (keyof T)[];
  sortable?: boolean;
  defaultSortKey?: keyof T | string;
  defaultSortDirection?: 'asc' | 'desc';
  selectable?: boolean;
  onSelectionChange?: (selectedKeys: string[]) => void;
  emptyMessage?: string;
  emptyIllustration?: 'table' | 'list' | 'grid';
  actions?: (row: T) => React.ReactNode;
  actionsHeader?: string;
  className?: string;
  pagination?: {
    pageSize?: number;
    pageSizes?: number[];
    showPageSizeSelector?: boolean;
  };
  loading?: boolean;
  striped?: boolean;
  hoverable?: boolean;
  bordered?: boolean;
}

function SortableHeader<T>({
  column,
  sortKey,
  sortDirection,
  onSort,
}: {
  column: Column<T>;
  sortKey: keyof T | string | undefined;
  sortDirection: 'asc' | 'desc';
  onSort: (key: keyof T | string) => void;
}) {
  if (!column.sortable) {
    return <th scope="col" className="px-4 py-3 text-left text-body-sm font-medium text-text-secondary">{column.header}</th>;
  }

  const isActive = sortKey === column.key;
  return (
    <th scope="col" style={{ width: column.width }}>
      <button
        type="button"
        onClick={() => onSort(column.key)}
        className="flex items-center gap-1.5 px-4 py-3 text-left text-body-sm font-medium text-text-secondary hover:text-charcoal-900 transition-colors"
      >
        {column.header}
        {isActive ? (
          sortDirection === 'asc' ? <ChevronUp className="w-4 h-4 text-primary" /> : <ChevronDown className="w-4 h-4 text-primary" />
        ) : (
          <div className="flex flex-col -space-y-1 opacity-40">
            <ChevronUp className="w-3 h-3" />
            <ChevronDown className="w-3 h-3" />
          </div>
        )}
      </button>
    </th>
  );
}

function SearchInput({ placeholder = 'Search...', value, onChange }: { placeholder?: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative max-w-xs">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
      <input
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full pl-10 pr-4 py-2 text-body-sm bg-white border border-border rounded-lg placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
      />
    </div>
  );
}

function Pagination<T>({
  currentPage,
  totalPages,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 25, 50, 100],
  showPageSizeSelector = true,
}: {
  currentPage: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  pageSizes?: number[];
  showPageSizeSelector?: boolean;
}) {
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  const pages = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | 'ellipsis')[] = [1];
    if (currentPage > 3) pages.push('ellipsis');
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push('ellipsis');
    if (totalPages > 1) pages.push(totalPages);
    return pages;
  }, [currentPage, totalPages]);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-4 py-3 border-t border-border">
      <div className="flex items-center gap-3 text-body-sm text-text-secondary">
        <span>Showing {startItem} to {endItem} of {totalItems} results</span>
        {showPageSizeSelector && (
          <select
            value={pageSize}
            onChange={e => onPageSizeChange(Number(e.target.value))}
            className="px-3 py-1.5 text-body-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {pageSizes.map(size => (
              <option key={size} value={size}>
                {size} per page
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          <ChevronDown className="w-4 h-4 rotate-180" />
        </Button>
        {pages.map((page, index) =>
          page === 'ellipsis' ? (
            <span key={index} className="px-2 text-text-muted">...</span>
          ) : (
            <Button
              key={page}
              variant={currentPage === page ? 'primary' : 'ghost'}
              size="sm"
              onClick={() => onPageChange(page as number)}
              className="min-w-[36px]"
            >
              {page}
            </Button>
          )
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          <ChevronDown className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  keyExtractor,
  searchable = true,
  searchPlaceholder = 'Search...',
  searchKeys,
  sortable = true,
  defaultSortKey,
  defaultSortDirection = 'desc',
  selectable = false,
  onSelectionChange,
  emptyMessage = 'No data available',
  emptyIllustration = 'table',
  actions,
  actionsHeader = 'Actions',
  className = '',
  pagination: paginationConfig,
  loading = false,
  striped = false,
  hoverable = false,
  bordered = true,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<keyof T | string | undefined>(defaultSortKey);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(defaultSortDirection);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [activeRowKey, setActiveRowKey] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(paginationConfig?.pageSize ?? 10);

  const selectAllCheckboxRef = useRef<HTMLInputElement>(null);

  const handleSort = (key: keyof T | string) => {
    if (sortKey === key) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDirection(defaultSortDirection);
    }
    setCurrentPage(1);
  };

  const handleSelectionChange = (key: string, checked: boolean) => {
    const newSelected = checked ? [...selectedKeys, key] : selectedKeys.filter(k => k !== key);
    setSelectedKeys(newSelected);
    onSelectionChange?.(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    const keys = filteredData.map(keyExtractor);
    const newSelected = checked ? keys : [];
    setSelectedKeys(newSelected);
    onSelectionChange?.(newSelected);
  };

  const filteredData = useMemo(() => {
    let result = [...data];

    if (searchQuery && searchable) {
      const keys = searchKeys ?? (Object.keys(data[0] ?? {}) as (keyof T)[]);
      const query = searchQuery.toLowerCase();
      result = result.filter(row =>
        keys.some(key => {
          const value = row[key];
          return value != null && String(value).toLowerCase().includes(query);
        })
      );
    }

    if (sortKey && sortable) {
      result.sort((a, b) => {
        const aVal = a[sortKey];
        const bVal = b[sortKey];
        if (aVal == null && bVal == null) return 0;
        if (aVal == null) return 1;
        if (bVal == null) return -1;
        const comparison = String(aVal).localeCompare(String(bVal), undefined, { numeric: true });
        return sortDirection === 'asc' ? comparison : -comparison;
      });
    }

    return result;
  }, [data, searchQuery, searchKeys, sortKey, sortDirection, sortable, searchable]);

  const paginatedData = useMemo(() => {
    if (!paginationConfig) return filteredData;
    const start = (currentPage - 1) * pageSize;
    return filteredData.slice(start, start + pageSize);
  }, [filteredData, currentPage, pageSize, paginationConfig]);

  // Handle indeterminate state for select all checkbox
  useEffect(() => {
    if (selectAllCheckboxRef.current) {
      const allSelected = paginatedData.length > 0 && paginatedData.every(row => selectedKeys.includes(keyExtractor(row)));
      const selectedOnPage = paginatedData.filter(row => selectedKeys.includes(keyExtractor(row))).length;
      const someSelected = selectedOnPage > 0 && selectedOnPage < paginatedData.length;
      selectAllCheckboxRef.current.indeterminate = someSelected && !allSelected;
    }
  }, [selectedKeys, paginatedData, keyExtractor]);

  const totalPages = paginationConfig ? Math.ceil(filteredData.length / pageSize) : 1;

  const handlePageChange = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  return (
    <div className={cn('rounded-xl border border-border bg-white overflow-hidden', className)}>
      {searchable && (
        <div className="px-4 py-3 border-b border-border bg-warm-50">
          <SearchInput placeholder={searchPlaceholder} value={searchQuery} onChange={setSearchQuery} />
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full" role="grid">
          <thead className="bg-warm-50">
            <tr className={cn(bordered && 'border-b border-border')}>
              {selectable && (
                <th className="w-12 px-4 py-3">
                  <input
                    type="checkbox"
                    ref={selectAllCheckboxRef}
                    checked={paginatedData.length > 0 && paginatedData.every(row => selectedKeys.includes(keyExtractor(row)))}
                    onChange={e => handleSelectAll(e.target.checked)}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                    aria-label="Select all rows"
                  />
                </th>
              )}
              {columns.map((column, index) => (
                <SortableHeader
                  key={index}
                  column={column}
                  sortKey={sortKey}
                  sortDirection={sortDirection}
                  onSort={handleSort}
                />
              ))}
              {actions && <th className="px-4 py-3 text-left text-body-sm font-medium text-text-secondary">{actionsHeader}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0)} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-3 text-text-secondary">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    <span className="text-body">Loading...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0)} className="px-4 py-12 text-center">
                  <div className="flex flex-col items-center gap-3 text-text-secondary">
                    {emptyIllustration === 'table' && (
                      <svg className="w-12 h-12 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                    )}
                    <span className="text-body">{emptyMessage}</span>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIndex) => {
                const rowKey = keyExtractor(row);
                const isSelected = selectedKeys.includes(rowKey);
                const isHighlighted = selectable ? isSelected : activeRowKey === rowKey;
                return (
                  <tr
                    key={rowKey}
                    className={cn(
                      'transition-colors',
                      hoverable && 'hover:bg-warm-50',
                      striped && rowIndex % 2 === 1 && 'bg-warm-50/50',
                      isHighlighted && 'bg-primary-light/50',
                      'cursor-pointer'
                    )}
                    aria-selected={isHighlighted || undefined}
                    tabIndex={0}
                    onClick={event => {
                      if (
                        event.target instanceof Element &&
                        event.target.closest('button, a, input, select, textarea, [role="button"], [role="menuitem"]')
                      ) return;
                      if (selectable) {
                        handleSelectionChange(rowKey, !isSelected);
                      } else {
                        setActiveRowKey(current => current === rowKey ? null : rowKey);
                      }
                    }}
                    onKeyDown={event => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        if (selectable) {
                          handleSelectionChange(rowKey, !isSelected);
                        } else {
                          setActiveRowKey(current => current === rowKey ? null : rowKey);
                        }
                      }
                    }}
                  >
                    {selectable && (
                      <td className="px-4 py-3" onClick={event => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={e => handleSelectionChange(rowKey, e.target.checked)}
                          className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                          aria-label={`Select row ${rowKey}`}
                        />
                      </td>
                    )}
                    {columns.map((column, colIndex) => {
                      const value = row[column.key as keyof T];
                      const rendered = column.render
                        ? column.render(value, row)
                        : column.accessor
                        ? column.accessor(row)
                        : value != null
                        ? String(value)
                        : '—';
                      return (
                        <td
                          key={colIndex}
                          className={cn(
                            'px-4 py-3 text-body-sm text-charcoal-700',
                            column.align === 'center' && 'text-center',
                            column.align === 'right' && 'text-right'
                          )}
                        >
                          {rendered}
                        </td>
                      );
                    })}
                    {actions && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end">{actions(row)}</div>
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {paginationConfig && totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalItems={filteredData.length}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          pageSizes={paginationConfig.pageSizes}
          showPageSizeSelector={paginationConfig.showPageSizeSelector}
        />
      )}
    </div>
  );
}

// Helper to create common column types
export function createTextColumn<T>(key: keyof T, header: string, options?: Partial<Column<T>>): Column<T> {
  return { key, header, ...options };
}

export function createStatusColumn<T>(
  key: keyof T,
  header: string,
  statusMap: Record<string, { label: string; variant: 'default' | 'primary' | 'success' | 'warning' | 'error' }>
): Column<T> {
  return {
    key,
    header,
    render: (value: unknown) => {
      const status = statusMap[String(value)] ?? { label: String(value), variant: 'default' };
      return (
        <span
          className={cn(
            'inline-flex items-center px-2.5 py-0.5 rounded-full text-body-xs font-medium',
            {
              'bg-primary-light text-primary': status.variant === 'primary',
              'bg-emerald-100 text-emerald-700': status.variant === 'success',
              'bg-warm-100 text-warm-700': status.variant === 'warning',
              'bg-rose-100 text-rose-700': status.variant === 'error',
              'bg-charcoal-100 text-charcoal-700': status.variant === 'default',
            }
          )}
        >
          {status.label}
        </span>
      );
    },
  };
}

export function createCurrencyColumn<T>(key: keyof T, header: string, currency = 'PHP'): Column<T> {
  return {
    key,
    header,
    align: 'right',
    render: (value: unknown) => {
      const num = typeof value === 'number' ? value : Number(value);
      return new Intl.NumberFormat('en-PH', { style: 'currency', currency, minimumFractionDigits: 0 }).format(num);
    },
  };
}

export function createDateColumn<T>(key: keyof T, header: string, options?: { format?: 'short' | 'long' | 'relative' }): Column<T> {
  return {
    key,
    header,
    render: (value: unknown) => {
      if (!value) return '—';
      const date = new Date(String(value));
      if (isNaN(date.getTime())) return 'Invalid date';

      const { format = 'short' } = options ?? {};
      if (format === 'relative') {
        const diff = Date.now() - date.getTime();
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        if (days < 7) return `${days}d ago`;
        if (days < 30) return `${Math.floor(days / 7)}w ago`;
        return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
      }
      return date.toLocaleDateString('en-PH', format === 'long' ? { year: 'numeric', month: 'long', day: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });
    },
  };
}

export function createActionColumn<T>(
  actions: (row: T) => React.ReactNode,
  header = 'Actions'
): Column<T> {
  return {
    key: 'actions' as keyof T,
    header,
    render: (_, row) => actions(row),
    sortable: false,
    width: '120px',
  };
}