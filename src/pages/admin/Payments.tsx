// ============================================================================
// CorecesCake Bakery - Admin Payments Page
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, CreditCard, Banknote, Smartphone, RefreshCw, CheckCircle2, Clock, XCircle, RotateCcw, DollarSign, Download, Eye, MoreHorizontal, FileText, AlertCircle, X, Calendar } from 'lucide-react';
import { Button, Input, Select, Badge, DropdownMenu, Modal, Card, Table } from '@/components/ui';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { containerPage } from '@/styles';
import { toast } from '@/context';
import type { Payment, PaymentMethod, PaymentStatus } from '@/types';
import { useAdminPayments } from '@/hooks';
import { downloadCsv } from '@/utils/downloadCsv';

// -----------------------------------------------------------------------------
// Payments Page
// -----------------------------------------------------------------------------

export function Payments() {
  const {
    items: payments,
    filteredItems: filteredPayments,
    paginatedItems,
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
    isLoading,
    error,
    refresh,
  } = useAdminPayments();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  const getStatusConfig = (status: PaymentStatus) => {
    const configs: Record<PaymentStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'neutral' | 'outline'; icon: React.ReactNode }> = {
      paid: { label: 'Paid', variant: 'success', icon: <CheckCircle2 className="w-3 h-3" /> },
      pending: { label: 'Pending', variant: 'warning', icon: <Clock className="w-3 h-3" /> },
      failed: { label: 'Failed', variant: 'error', icon: <XCircle className="w-3 h-3" /> },
      refunded: { label: 'Refunded', variant: 'outline', icon: <RotateCcw className="w-3 h-3" /> },
      partially_refunded: { label: 'Partially Refunded', variant: 'warning', icon: <AlertCircle className="w-3 h-3" /> },
    };
    return configs[status] || { label: status, variant: 'neutral', icon: <Clock className="w-3 h-3" /> };
  };

  const getMethodConfig = (method: PaymentMethod) => {
    const configs: Record<PaymentMethod, { label: string; icon: React.ReactNode }> = {
      gcash: { label: 'GCash', icon: <Smartphone className="w-4 h-4" /> },
      paymaya: { label: 'PayMaya', icon: <Smartphone className="w-4 h-4" /> },
      card: { label: 'Credit/Debit Card', icon: <CreditCard className="w-4 h-4" /> },
      bank_transfer: { label: 'Bank Transfer', icon: <Banknote className="w-4 h-4" /> },
      cash_on_pickup: { label: 'Cash on Pickup', icon: <Banknote className="w-4 h-4" /> },
    };
    return configs[method] || { label: method, icon: <CreditCard className="w-4 h-4" /> };
  };

  const handleViewDetails = (payment: Payment) => {
    setSelectedPayment(payment);
  };

  const handleExport = () => {
    downloadCsv(
      `corecescake-payments-${new Date().toISOString().split('T')[0]}.csv`,
      ['Payment ID', 'Order ID', 'Order Number', 'Customer', 'Amount', 'Currency', 'Method', 'Status', 'Transaction ID', 'Created', 'Paid At', 'Refunded Amount'],
      filteredPayments.map(payment => [
        payment.paymentId,
        payment.orderId,
        payment.orderNumber,
        payment.customerName,
        payment.amount,
        payment.currency,
        getMethodConfig(payment.method).label,
        payment.status,
        payment.transactionId || '',
        formatDate(payment.createdAt),
        payment.paidAt ? formatDate(payment.paidAt) : '',
        payment.refundedAmount || 0,
      ])
    );
    toast.success('Export complete', `${filteredPayments.length} payment(s) exported.`);
  };

  const handleDownloadReceipt = (payment: Payment) => {
    downloadCsv(
      `receipt-${payment.paymentId}.csv`,
      ['Field', 'Value'],
      [
        ['Payment ID', payment.paymentId],
        ['Order Number', payment.orderNumber],
        ['Order ID', payment.orderId],
        ['Customer', payment.customerName],
        ['Amount', payment.amount],
        ['Currency', payment.currency],
        ['Payment Method', getMethodConfig(payment.method).label],
        ['Status', payment.status],
        ['Transaction ID', payment.transactionId || 'N/A'],
        ['Created At', formatDate(payment.createdAt)],
        ['Paid At', payment.paidAt ? formatDate(payment.paidAt) : 'N/A'],
      ]
    );
    toast.success('Receipt downloaded', `Receipt for ${payment.paymentId} was exported.`);
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'paymentId',
      header: 'Payment ID',
      accessor: (row: Payment) => (
        <span className="font-mono text-body-sm font-medium text-charcoal-900">{row.paymentId}</span>
      ),
      width: '120px',
    },
    {
      key: 'order',
      header: 'Order',
      accessor: (row: Payment) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.orderNumber}</p>
          <p className="text-body-sm text-text-muted">Order #{row.orderId}</p>
        </div>
      ),
      minWidth: '160px',
    },
    {
      key: 'customer',
      header: 'Customer',
      accessor: (row: Payment) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.customerName}</p>
        </div>
      ),
      minWidth: '160px',
    },
    {
      key: 'amount',
      header: 'Amount',
      accessor: (row: Payment) => (
        <div className="text-right">
          <p className="font-medium text-charcoal-900">{formatCurrency(row.amount)} {row.currency}</p>
        </div>
      ),
      width: '140px',
    },
    {
      key: 'method',
      header: 'Method',
      accessor: (row: Payment) => {
        const config = getMethodConfig(row.method);
        return (
          <div className="flex items-center gap-2">
            <span className="text-charcoal-400">{config.icon}</span>
            <span className="font-medium text-charcoal-900">{config.label}</span>
          </div>
        );
      },
      width: '160px',
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (row: Payment) => {
        const config = getStatusConfig(row.status);
        return (
          <Badge variant={config.variant} className="gap-1">
            {config.icon}
            {config.label}
          </Badge>
        );
      },
      width: '160px',
    },
    {
      key: 'transactionId',
      header: 'Transaction ID',
      accessor: (row: Payment) => (
        <span className="font-mono text-body-sm text-text-muted">{row.transactionId || 'N/A'}</span>
      ),
      width: '180px',
    },
    {
      key: 'paidAt',
      header: 'Paid At',
      accessor: (row: Payment) => (
        <span className="text-body-sm text-text-muted">
          {row.paidAt ? formatDate(row.paidAt) : row.status === 'pending' ? 'Awaiting payment' : '—'}
        </span>
      ),
      width: '140px',
    },
    {
      key: 'createdAt',
      header: 'Created',
      accessor: (row: Payment) => (
        <span className="text-body-sm text-text-muted">{formatDate(row.createdAt)}</span>
      ),
      width: '140px',
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row: Payment) => (
        <DropdownMenu
          items={[
            { label: 'View Details', value: 'view', icon: <Eye className="w-4 h-4" />, onClick: () => handleViewDetails(row) },
            { label: 'Download Receipt', value: 'receipt', icon: <FileText className="w-4 h-4" />, onClick: () => handleDownloadReceipt(row) },
          ]}
          trigger={
            <Button variant="ghost" size="icon" aria-label="More actions">
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          }
        />
      ),
      width: '100px',
    },
  ], []);

  const stats = useMemo(() => {
    const total = payments.length;
    const paid = payments.filter(p => p.status === 'paid').length;
    const pending = payments.filter(p => p.status === 'pending').length;
    const failed = payments.filter(p => p.status === 'failed').length;
    const refunded = payments.filter(p => p.status === 'refunded').length;
    const partiallyRefunded = payments.filter(p => p.status === 'partially_refunded').length;
    const totalRevenue = payments
      .filter(p => p.status === 'paid' || p.status === 'partially_refunded')
      .reduce((sum, p) => sum + p.amount, 0);
    const totalRefunded = payments
      .filter(p => p.status === 'refunded' || p.status === 'partially_refunded')
      .reduce((sum, p) => sum + (p.refundedAmount || 0), 0);
    const netRevenue = totalRevenue - totalRefunded;
    return { total, paid, pending, failed, refunded, partiallyRefunded, totalRevenue, totalRefunded, netRevenue };
  }, [payments]);

  return (
    <div className="min-h-screen bg-charcoal-50">
      {/* Page Header */}
      <div className="bg-white border-b border-border">
        <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-display-md font-display font-medium text-charcoal-900">
                Payments
              </h1>
              <p className="text-body text-text-muted mt-1">
                Monitor transactions, manage refunds, and track payment status
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
                Export
              </Button>
              <Button variant="outline" leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />} onClick={() => refresh()} disabled={isLoading}>
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Total Transactions" value={stats.total} icon={<CreditCard className="w-5 h-5" />} color="primary" />
          <StatCard title="Paid" value={stats.paid} icon={<CheckCircle2 className="w-5 h-5" />} color="success" />
          <StatCard title="Pending" value={stats.pending} icon={<Clock className="w-5 h-5" />} color="warning" />
          <StatCard title="Failed" value={stats.failed} icon={<XCircle className="w-5 h-5" />} color="error" />
          <StatCard title="Refunded" value={stats.refunded + stats.partiallyRefunded} icon={<RotateCcw className="w-5 h-5" />} color="primary" />
          <StatCard title="Net Revenue" value={formatCurrency(stats.netRevenue)} icon={<DollarSign className="w-5 h-5" />} color="accent" />
        </div>
      </div>

      {error && (
        <div className={containerPage} style={{ paddingTop: '0.5rem', paddingBottom: '0.5rem' }}>
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
            <span className="text-body-sm">Error: {error}</span>
            <Button variant="ghost" size="sm" onClick={() => refresh()}>Retry</Button>
          </div>
        </div>
      )}

      {/* Filters Toolbar */}
      <Card className={containerPage + ' mb-6 p-4 sm:p-5'} style={{ paddingTop: '1rem', paddingBottom: '1rem' }}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(150px,170px)_minmax(140px,160px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by payment ID, order #, customer, transaction ID..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ search: e.target.value })}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search payments"
            />
          </div>

          <Select
            value={filters.status || ''}
            onChange={(e) => setFilters({ status: e.target.value as PaymentStatus | '' })}
            options={[
              { value: '', label: 'All Statuses' },
              { value: 'paid', label: 'Paid' },
              { value: 'pending', label: 'Pending' },
              { value: 'failed', label: 'Failed' },
              { value: 'refunded', label: 'Refunded' },
              { value: 'partially_refunded', label: 'Partially Refunded' },
            ]}
            aria-label="Filter by status"
          />

          <Select
            value={filters.method || ''}
            onChange={(e) => setFilters({ method: e.target.value as PaymentMethod | '' })}
            options={[
              { value: '', label: 'All Methods' },
              { value: 'gcash', label: 'GCash' },
              { value: 'paymaya', label: 'PayMaya' },
              { value: 'card', label: 'Credit/Debit Card' },
              { value: 'bank_transfer', label: 'Bank Transfer' },
              { value: 'cash_on_pickup', label: 'Cash on Pickup' },
            ]}
            aria-label="Filter by payment method"
          />

          <Input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => setFilters({ dateFrom: e.target.value, dateTo: e.target.value })}
            className="w-full"
            leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
            aria-label="Filter payments by date"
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

      {/* Data Table */}
      <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
        <Card>
          <Table
            columns={columns}
            data={paginatedItems}
            keyExtractor={(row) => row.paymentId}
            selection={{
              selectedKeys: new Set(selectedIds),
              onSelectionChange: (keys) => setSelectedIds(Array.from(keys)),
            }}
            emptyMessage="No payments found"
            emptyAction={<p className="text-text-muted">Try adjusting your search or filters</p>}
          />
        </Card>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p className="text-body-sm text-text-muted">
            Showing <span className="font-medium text-charcoal-900">{paginatedItems.length}</span> of{' '}
            <span className="font-medium text-charcoal-900">{totalCount}</span> payments
          </p>
          <div className="flex items-center gap-2">
            <Select
              value={String(pageSize)}
              onChange={(e) => setPageSize(Number(e.target.value))}
              options={[
                { value: '10', label: '10 per page' },
                { value: '20', label: '20 per page' },
                { value: '50', label: '50 per page' },
                { value: '100', label: '100 per page' },
              ]}
              className="w-auto"
            />
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" onClick={() => setPage(currentPage - 1)} disabled={currentPage <= 1}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="text-body-sm text-text-muted px-2">
                Page {currentPage} of {totalPages || 1}
              </span>
              <Button variant="outline" size="sm" onClick={() => setPage(currentPage + 1)} disabled={currentPage >= totalPages}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* View Payment Details Modal */}
      <Modal
        isOpen={!!selectedPayment}
        onClose={() => setSelectedPayment(null)}
        title="Payment Details"
        size="lg"
      >
        {selectedPayment && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Payment Info</h4>
                <dl className="space-y-3 text-body-sm">
                  <div><dt className="text-text-muted">Payment ID</dt><dd className="font-medium">{selectedPayment.paymentId}</dd></div>
                  <div><dt className="text-text-muted">Order Number</dt><dd>{selectedPayment.orderNumber}</dd></div>
                  <div><dt className="text-text-muted">Order ID</dt><dd>{selectedPayment.orderId}</dd></div>
                  <div><dt className="text-text-muted">Customer</dt><dd className="font-medium">{selectedPayment.customerName}</dd></div>
                  <div><dt className="text-text-muted">Amount</dt><dd className="font-medium text-heading-md">{formatCurrency(selectedPayment.amount)} {selectedPayment.currency}</dd></div>
                  <div><dt className="text-text-muted">Method</dt><dd>{getMethodConfig(selectedPayment.method).label}</dd></div>
                  <div><dt className="text-text-muted">Transaction ID</dt><dd className="font-mono text-body-sm">{selectedPayment.transactionId || 'N/A'}</dd></div>
                </dl>
              </div>
              <div>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Status & Timestamps</h4>
                <dl className="space-y-3 text-body-sm">
                  <div>
                    <dt className="text-text-muted">Status</dt>
                    <dd>
                      <Badge variant={getStatusConfig(selectedPayment.status).variant} className="gap-1">
                        {getStatusConfig(selectedPayment.status).icon}
                        {getStatusConfig(selectedPayment.status).label}
                      </Badge>
                    </dd>
                  </div>
                  <div><dt className="text-text-muted">Created</dt><dd>{formatDate(selectedPayment.createdAt)}</dd></div>
                  <div><dt className="text-text-muted">Paid At</dt><dd>{selectedPayment.paidAt ? formatDate(selectedPayment.paidAt) : '—'}</dd></div>
                  <div><dt className="text-text-muted">Updated</dt><dd>{formatDate(selectedPayment.updatedAt)}</dd></div>
                  {selectedPayment.refundedAt && (
                    <>
                      <div><dt className="text-text-muted">Refunded At</dt><dd>{formatDate(selectedPayment.refundedAt)}</dd></div>
                      <div><dt className="text-text-muted">Refund Amount</dt><dd className="font-medium text-red-600">{formatCurrency(selectedPayment.refundedAmount || 0)}</dd></div>
                      <div><dt className="text-text-muted">Refund Reason</dt><dd>{selectedPayment.refundReason || 'N/A'}</dd></div>
                    </>
                  )}
                </dl>
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => setSelectedPayment(null)} className="flex-1">
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Helper Components
// -----------------------------------------------------------------------------

function StatCard({ title, value, icon, color }: { title: string; value: string | number; icon: React.ReactNode; color: 'primary' | 'warning' | 'success' | 'neutral' | 'accent' | 'error' }) {
  const colorClasses = {
    primary: 'bg-primary-light text-primary',
    warning: 'bg-warm-100 text-warm-500',
    success: 'bg-green-100 text-green-500',
    neutral: 'bg-charcoal-100 text-charcoal-500',
    accent: 'bg-amber-100 text-amber-500',
    error: 'bg-red-100 text-red-500',
  };

  return (
    <div className="bg-white rounded-xl border border-border p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-body-sm text-text-muted">{title}</p>
          <p className="text-display-sm font-display font-medium text-charcoal-900 mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}