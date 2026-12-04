// ============================================================================
// SweetCrumb Bakery - Admin Orders Page (Refactored)
// ============================================================================

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Calendar, Truck, AlertTriangle, Download, ShoppingCart, Package, FileText, ChevronDown, X } from 'lucide-react';
import {
  Button,
  Alert,
  Input,
  Select,
  Card,
  Modal,
  Table,
  createOrderColumns,
  DropdownMenu,
} from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';
import { toast } from '@/context';
import type { OrderStatusName } from '@/types';
import type { OrderRecord } from '@/data/mockData.types';
import type { OrderFilters } from '@/hooks/useOrders';
import { useAdminOrders } from '@/hooks';
import { OrderDetailModal, StatusUpdateModal } from '@/components/orders';
import { EmptyState } from '@/components/common';
import { StatCard } from '@/components/common';
import { canTransitionOrderStatus } from '@/utils/orderStore';
import { downloadCsv } from '@/utils/downloadCsv';

const statusOptions: Array<{ value: OrderStatusName | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Confirmed' },
  { value: 'Preparing', label: 'Preparing' },
  { value: 'Ready for Pickup', label: 'Ready for Pickup' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const sortOptions: Array<{ value: NonNullable<OrderFilters['sortBy']>; label: string }> = [
  { value: 'date-desc', label: 'Newest First' },
  { value: 'date-asc', label: 'Oldest First' },
  { value: 'amount-desc', label: 'Highest Amount' },
  { value: 'amount-asc', label: 'Lowest Amount' },
];

export function Orders() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showPrintModal, setShowPrintModal] = useState<string | null>(null);

  const {
    orders,
    filteredOrders,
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
    updateOrderStatus,
    isLoading,
    error,
    refresh,
  } = useAdminOrders();

  const pendingCount = orders.filter((order) => order.statusName === 'Pending').length;
  const preparingCount = orders.filter((order) => order.statusName === 'Preparing').length;
  const readyCount = orders.filter((order) => order.statusName === 'Ready for Pickup').length;
  const requestedOrderId = searchParams.get('order');
  const requestedAction = searchParams.get('action');

  useEffect(() => {
    if (!requestedOrderId || isLoading) return;
    const order = orders.find(item => item.orderId === requestedOrderId);
    if (order) {
      setSelectedOrder(order);
      setShowStatusModal(requestedAction === 'status');
      setShowDetailModal(requestedAction !== 'status');
    } else {
      toast.error('Order not found', 'The order linked from the dashboard is no longer available.');
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('order');
    nextParams.delete('action');
    setSearchParams(nextParams, { replace: true });
  }, [requestedOrderId, requestedAction, isLoading, orders, searchParams, setSearchParams]);

  const printOrder = showPrintModal ? orders.find(order => order.orderId === showPrintModal) : undefined;

  // Selection handlers
  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedOrders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedOrders.map(o => o.orderId));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkStatusChange = async (status: OrderStatusName) => {
    if (!selectedIds.length) return;
    const selectedOrders = selectedIds.map(id => orders.find(order => order.orderId === id));
    const invalidOrder = selectedOrders.find(order => !order || !canTransitionOrderStatus(order.statusName, status));
    if (invalidOrder) {
      toast.error('Status update unavailable', 'One or more selected orders cannot be moved to that status.');
      return;
    }
    const reason = status === 'Cancelled'
      ? window.prompt('Enter a reason for cancelling these orders:')
      : undefined;
    if (status === 'Cancelled' && !reason?.trim()) return;
    try {
      for (const id of selectedIds) {
        await updateOrderStatus(id, status, reason || undefined);
      }
      const count = selectedIds.length;
      setSelectedIds([]);
      toast.success('Status updated', `${count} order(s) updated to ${status}.`);
    } catch {
      toast.error('Failed to update', 'Some orders could not be updated.');
    }
  };

  const handleExport = () => {
    const headers = ['Order ID', 'Customer', 'Email', 'Date', 'Items', 'Total', 'Status', 'Pickup', 'Pickup Time'];
    const csvRows = filteredOrders.map(order => [
      order.orderId,
      order.customerName,
      order.customerEmail,
      formatDate(order.orderDate),
      order.itemCount,
      order.totalAmount,
      order.statusName,
      order.pickupDate ? formatDate(order.pickupDate) : 'Not scheduled',
      order.pickupTime,
    ]);
    downloadCsv(`orders-export-${new Date().toISOString().split('T')[0]}.csv`, headers, csvRows);
    toast.success('Export complete', `${filteredOrders.length} matching order(s) exported to CSV.`);
  };

  const handlePrintPackingSlip = (orderId: string) => {
    setShowPrintModal(orderId);
  };

  const columns = createOrderColumns<OrderRecord>(
    (order) => {
      setSelectedOrder(order);
      setShowDetailModal(true);
    },
    (order) => {
      setSelectedOrder(order);
      setShowStatusModal(true);
    },
    handlePrintPackingSlip
  );

  const handleSortChange = (key: string, direction: 'asc' | 'desc') => {
    const sortMap: Record<string, OrderFilters['sortBy']> = {
      'orderDate_desc': 'date-desc',
      'orderDate_asc': 'date-asc',
      'totalAmount_desc': 'amount-desc',
      'totalAmount_asc': 'amount-asc',
    };
    setFilters({ sortBy: sortMap[`${key}_${direction}`] });
  };

  const handleStatusUpdate = async (newStatus: OrderStatusName, reason?: string) => {
    if (!selectedOrder) return;
    try {
      await updateOrderStatus(selectedOrder.orderId, newStatus, reason);
      setShowStatusModal(false);
      setSelectedOrder(null);
    } catch (statusError) {
      toast.error('Status update failed', statusError instanceof Error ? statusError.message : 'Please try again.');
      throw statusError;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Orders</h1>
          <p className="text-body text-text-muted mt-1">Manage and process customer orders</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
            Export CSV
          </Button>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <Card className="p-4 border-primary">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-body-sm text-text-secondary">
              {selectedIds.length} order{selectedIds.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex flex-wrap gap-2">
              <DropdownMenu
                items={[
                  { value: 'confirmed', label: 'Mark as Confirmed', onClick: () => handleBulkStatusChange('Confirmed') },
                  { value: 'preparing', label: 'Mark as Preparing', onClick: () => handleBulkStatusChange('Preparing') },
                  { value: 'ready', label: 'Mark as Ready for Pickup', onClick: () => handleBulkStatusChange('Ready for Pickup') },
                  { value: 'completed', label: 'Mark as Completed', onClick: () => handleBulkStatusChange('Completed') },
                  { value: 'cancelled', label: 'Mark as Cancelled', dangerous: true, onClick: () => handleBulkStatusChange('Cancelled') },
                ]}
                trigger={<Button variant="outline">Bulk Actions <ChevronDown className="w-4 h-4 ml-1" /></Button>}
              />
              <Button variant="ghost" size="sm" onClick={() => setSelectedIds([])}>
                Clear Selection
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Orders" value={orders.length} icon={<ShoppingCart className="w-5 h-5" />} changeType="neutral" />
        <StatCard title="Pending" value={pendingCount} icon={<AlertTriangle className="w-5 h-5" />} changeType="neutral" />
        <StatCard title="Preparing" value={preparingCount} icon={<Package className="w-5 h-5" />} changeType="neutral" />
        <StatCard title="Ready" value={readyCount} icon={<Truck className="w-5 h-5" />} changeType="neutral" />
      </div>

      {/* Filters Toolbar */}
      <Card className="mb-6 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(140px,160px)_minmax(160px,180px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by order ID, customer, email..."
              value={filters.search}
              onChange={(e) => setFilters({ search: e.target.value })}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search orders"
            />
          </div>

          <Select
            value={filters.status}
            onValueChange={(value) => {
              const selected = statusOptions.find((option) => option.value === value);
              if (selected) setFilters({ status: selected.value });
            }}
            options={statusOptions}
            aria-label="Filter orders by status"
          />

          <Input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters({ dateFrom: e.target.value, dateTo: e.target.value })}
            className="w-full"
            leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
            aria-label="Filter orders by date"
          />

          <Select
            value={filters.sortBy}
            onValueChange={(value) => {
              const selected = sortOptions.find((option) => option.value === value);
              if (selected) setFilters({ sortBy: selected.value });
            }}
            options={sortOptions}
            aria-label="Sort orders"
          />

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="text-error sm:col-span-2 sm:justify-self-end lg:col-span-1"
              onClick={clearFilters}
            >
              <X className="mr-1 h-4 w-4" /> Clear filters
            </Button>
          )}
        </div>
      </Card>

      {/* Orders Table */}
      <Card>
        {error && (
          <div className="p-4">
            <Alert variant="error">
              <div className="flex items-center justify-between gap-3">
                <span>{error}</span>
                <Button variant="outline" size="sm" onClick={() => void refresh()}>Retry</Button>
              </div>
            </Alert>
          </div>
        )}
        {paginatedOrders.length === 0 ? (
          <EmptyState
            illustration="orders"
            title={isLoading ? 'Loading orders...' : 'No orders found'}
            description={isLoading ? 'Please wait while your orders are loaded.' : 'Try adjusting your filters or search terms'}
            action={hasActiveFilters ? {
              label: 'Clear Filters',
              onClick: clearFilters,
              variant: 'outline',
            } : undefined}
          />
        ) : (
          <>
            <Table
              columns={columns}
              data={paginatedOrders}
              keyExtractor={(order) => order.orderId}
              sortable
              onSort={handleSortChange}
              defaultSortKey="orderDate"
              defaultSortDirection="desc"
              pagination={{
                page: currentPage,
                pageSize,
                total: totalCount,
                onPageChange: setPage,
                onPageSizeChange: setPageSize,
              }}
              selection={{
                selectedKeys: new Set(selectedIds),
                onSelectionChange: (keys) => setSelectedIds(Array.from(keys)),
              }}
            />
          </>
        )}
      </Card>

      {selectedOrder && (
        <OrderDetailModal
          isOpen={showDetailModal}
          order={selectedOrder}
          onClose={() => { setShowDetailModal(false); setSelectedOrder(null); }}
          onPrint={() => {
            setShowDetailModal(false);
            setShowPrintModal(selectedOrder.orderId);
          }}
        />
      )}

      {selectedOrder && (
        <StatusUpdateModal
          isOpen={showStatusModal}
          onClose={() => { setShowStatusModal(false); setSelectedOrder(null); }}
          orderId={selectedOrder.orderId}
          currentStatus={selectedOrder.statusName}
          onUpdate={handleStatusUpdate}
        />
      )}

      {/* Print Packing Slip Modal */}
      <Modal
        isOpen={!!showPrintModal}
        onClose={() => setShowPrintModal(null)}
        title="Packing Slip"
        size="lg"
      >
        {showPrintModal && printOrder && (
          <PackingSlipPrintView order={printOrder} onClose={() => setShowPrintModal(null)} />
        )}
        {showPrintModal && !printOrder && (
          <EmptyState illustration="orders" title="Order not found" description="This order is no longer available." />
        )}
      </Modal>
    </div>
  );
}

// Packing Slip Print View Component
function PackingSlipPrintView({ order, onClose }: { order: OrderRecord; onClose: () => void }) {
  const handlePrint = () => {
    window.print();
  };
  const subtotal = order.items.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Print Header */}
      <div className="flex items-center justify-between mb-6 print:hidden">
        <h2 className="text-heading-lg font-medium text-charcoal-900">Packing Slip</h2>
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={handlePrint} leftIcon={<FileText className="w-4 h-4" />}>
            Print
          </Button>
        </div>
      </div>

      {/* Packing Slip Content */}
      <div className="bg-white p-8 rounded-lg border border-border" style={{ maxWidth: '800px', margin: '0 auto' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-8 pb-6 border-b-2 border-charcoal-900">
          <div>
            <h1 className="text-display-md font-display font-medium text-charcoal-900">CorecesCake Bakery</h1>
            <p className="text-body text-text-muted">Sweet treats made with love</p>
          </div>
          <div className="text-right">
            <p className="text-heading-sm font-mono font-medium text-charcoal-900">Packing Slip</p>
            <p className="text-body-sm text-text-muted">Order #{order.orderId}</p>
          </div>
        </div>

        {/* Order Info */}
        <div className="grid grid-cols-2 gap-6 mb-8">
          <div>
            <h3 className="font-medium text-charcoal-900 mb-3 border-b border-border pb-2">Customer Information</h3>
            <dl className="space-y-2 text-body-sm">
              <div className="flex"><dt className="w-24 text-text-muted">Name:</dt><dd className="font-medium">{order.customerName}</dd></div>
              <div className="flex"><dt className="w-24 text-text-muted">Email:</dt><dd>{order.customerEmail}</dd></div>
              <div className="flex"><dt className="w-24 text-text-muted">Phone:</dt><dd>{order.customerPhone}</dd></div>
            </dl>
          </div>
          <div>
            <h3 className="font-medium text-charcoal-900 mb-3 border-b border-border pb-2">Order Details</h3>
            <dl className="space-y-2 text-body-sm">
              <div className="flex"><dt className="w-24 text-text-muted">Order Date:</dt><dd>{formatDate(order.orderDate)}</dd></div>
              <div className="flex"><dt className="w-24 text-text-muted">Pickup Date:</dt><dd className="font-medium">{order.pickupDate ? formatDate(order.pickupDate) : 'Not scheduled'}</dd></div>
              <div className="flex"><dt className="w-24 text-text-muted">Pickup Time:</dt><dd className="font-medium">{order.pickupTime || 'Not scheduled'}</dd></div>
              <div className="flex"><dt className="w-24 text-text-muted">Status:</dt><dd>{order.statusName}</dd></div>
              {order.paymentMethod && <div className="flex"><dt className="w-24 text-text-muted">Payment:</dt><dd>{order.paymentMethod}</dd></div>}
            </dl>
          </div>
        </div>

        {/* Items Table */}
        <div className="mb-8">
          <h3 className="font-medium text-charcoal-900 mb-3 border-b border-border pb-2">Items</h3>
          <table className="w-full text-body-sm">
            <thead>
              <tr className="border-b-2 border-charcoal-900">
                <th className="text-left pb-2">Product</th>
                <th className="text-center pb-2 w-20">Qty</th>
                <th className="text-right pb-2 w-32">Price</th>
                <th className="text-right pb-2 w-32">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {order.items.map((item, index) => (
                <tr key={index}>
                  <td className="py-3 font-medium text-charcoal-900">{item.productName}</td>
                  <td className="py-3 text-center">{item.quantity}</td>
                  <td className="py-3 text-right">{formatCurrency(item.unitPriceAtOrder)}</td>
                  <td className="py-3 text-right font-medium">{formatCurrency(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="flex justify-end mb-8">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-body-sm">
              <span className="text-text-muted">Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            {order.discountAmount ? (
              <div className="flex justify-between text-body-sm">
                <span className="text-text-muted">Discount{order.promoCode ? ` (${order.promoCode})` : ''}</span>
                <span className="font-medium">-{formatCurrency(order.discountAmount)}</span>
              </div>
            ) : null}
            <div className="border-t border-charcoal-900 pt-2 flex justify-between">
              <span className="font-semibold text-charcoal-900">Total</span>
              <span className="font-semibold text-primary text-heading-sm">{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-border">
          <p className="text-body-sm text-text-muted text-center">
            Thank you for choosing CorecesCake Bakery!<br />
            For inquiries, contact us at info@corecescake.com or +63 2 8123 4567
          </p>
        </div>
      </div>
    </div>
  );
}