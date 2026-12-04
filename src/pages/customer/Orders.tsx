// ============================================================================
// SweetCrumb Bakery - My Orders Page (Refactored)
// ============================================================================

import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { X, Calendar, Search } from 'lucide-react';
import { Button, Input, Select, Card, Table, createOrderColumns, Breadcrumb } from '@/components/ui';
import type { OrderFilters } from '@/hooks/useOrders';
import { useAuth } from '@/context';
import type { OrderStatusName } from '@/types';
import { useOrders } from '@/hooks';
import { EmptyState } from '@/components/common';

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Preparing', label: 'Preparing' },
  { value: 'Ready for Pickup', label: 'Ready for Pickup' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const sortOptions = [
  { value: 'date-desc', label: 'Newest First' },
  { value: 'date-asc', label: 'Oldest First' },
  { value: 'amount-desc', label: 'Highest Amount' },
  { value: 'amount-asc', label: 'Lowest Amount' },
];

export function Orders() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    paginatedOrders,
    totalCount,
    totalPages,
    currentPage,
    pageSize,
    filters,
    setFilters,
    setPage,
    setPageSize,
    clearFilters,
    hasActiveFilters,
  } = useOrders(user?.id || '');

  const columns = createOrderColumns(order => navigate(`/orders/${order.orderId}`));

  const handleSortChange = (key: string, direction: 'asc' | 'desc') => {
    const sortMap: Record<string, string> = {
      'orderDate_desc': 'date-desc',
      'orderDate_asc': 'date-asc',
      'totalAmount_desc': 'amount-desc',
      'totalAmount_asc': 'amount-asc',
    };
    setFilters({ sortBy: sortMap[`${key}_${direction}`] as any });
  };

  return (
    <div className="min-h-screen bg-warm-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-border">
        <div className="container-page py-4">
          <Breadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'My Orders', current: true },
            ]}
          />
        </div>
      </div>

      <div className="container-page py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-display-md font-display font-medium text-charcoal-900">My Orders</h1>
            <p className="text-body text-text-muted mt-1">Track and manage your cake orders</p>
          </div>
          <Link to="/catalog">
            <Button leftIcon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>}>
              Order Again
            </Button>
          </Link>
        </div>

        {/* Inline Filters Toolbar */}
        <Card className="mb-6 p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_minmax(140px,165px)_minmax(130px,150px)_minmax(130px,150px)_minmax(145px,165px)_auto] lg:items-center lg:gap-2 xl:gap-3">
            <div className="sm:col-span-2 lg:col-span-1">
              <Input
                type="search"
                placeholder="Search order ID or cake..."
                value={filters.search}
                onChange={e => setFilters({ search: e.target.value })}
                leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                aria-label="Search orders"
              />
            </div>

            <Select
              value={filters.status}
              onValueChange={(value) => setFilters({ status: value as OrderStatusName | '' })}
              options={statusOptions}
              aria-label="Filter orders by status"
            />

            <Input
              type="date"
              value={filters.dateFrom}
              onChange={e => setFilters({ dateFrom: e.target.value })}
              className="w-full"
              leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
              aria-label="Orders from date"
            />

            <Input
              type="date"
              value={filters.dateTo}
              onChange={e => setFilters({ dateTo: e.target.value })}
              className="w-full"
              leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
              aria-label="Orders through date"
            />

            <Select
              value={filters.sortBy}
              onValueChange={(value) => setFilters({ sortBy: value as OrderFilters['sortBy'] })}
              options={sortOptions}
              aria-label="Sort orders"
            />

            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="sm:col-span-2 sm:justify-self-end lg:col-span-1"
              >
                <X className="mr-1 h-4 w-4" /> Clear filters
              </Button>
            )}
          </div>
        </Card>

        {/* Orders Table */}
        <Card>
          {paginatedOrders.length === 0 ? (
            <EmptyState
              illustration="orders"
              title={filters.search || hasActiveFilters ? 'No orders found' : 'No orders yet'}
              description={filters.search || hasActiveFilters
                ? 'Try adjusting your filters or search terms'
                : 'Start ordering delicious cakes!'}
              action={filters.search || hasActiveFilters ? {
                label: 'Clear Filters',
                onClick: clearFilters,
                variant: 'outline',
              } : {
                label: 'Browse Cakes',
                onClick: () => navigate('/catalog'),
                variant: 'primary',
                icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
              }}
            />
          ) : (
            <>
              <Table
                columns={columns}
                data={paginatedOrders}
                keyExtractor={order => order.orderId}
                sortable
                onSort={handleSortChange}
                defaultSortKey="orderDate"
                defaultSortDirection="desc"
                emptyMessage="No orders found"
                pagination={{
                  page: currentPage,
                  pageSize,
                  total: totalCount,
                  onPageChange: setPage,
                  onPageSizeChange: setPageSize,
                  pageSizeOptions: [10, 25, 50],
                }}
              />
            </>
          )}
        </Card>

      </div>
    </div>
  );
}