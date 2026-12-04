// ============================================================================
// CorecesCake Bakery - Admin Custom Requests Page
// ============================================================================

import React, { useState, useMemo } from 'react';
import { Search, Filter, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Download, RefreshCw, Eye, MoreHorizontal, FileText, MessageSquare, CheckCircle2, XCircle, Clock, DollarSign, AlertCircle, X, Calendar } from 'lucide-react';
import { Button, Input, Select, Badge, DropdownMenu, Modal, Card, Table } from '@/components/ui';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { containerPage } from '@/styles';
import { toast } from '@/context';
import type { CustomRequest, CustomRequestStatus } from '@/types';
import { useAdminCustomRequests } from '@/hooks';
import { downloadCsv } from '@/utils/downloadCsv';

const STATUS_OPTIONS: Array<{ value: CustomRequestStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'quoted', label: 'Quoted' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'ready', label: 'Ready' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

// -----------------------------------------------------------------------------
// Custom Requests Page
// -----------------------------------------------------------------------------

export function CustomRequests() {
  const {
    items: requests,
    filteredItems: filteredRequests,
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
    create: createRequest,
    update: updateRequest,
    delete: deleteRequest,
  } = useAdminCustomRequests();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<CustomRequest | null>(null);
  const [editRequest, setEditRequest] = useState<CustomRequest | null>(null);
  const [editForm, setEditForm] = useState<Partial<CustomRequest>>({});

  const getStatusLabel = (status: CustomRequestStatus): string => {
    const labels: Record<CustomRequestStatus, string> = {
      submitted: 'Submitted',
      quoted: 'Quoted',
      confirmed: 'Confirmed',
      in_progress: 'In Progress',
      ready: 'Ready',
      completed: 'Completed',
      cancelled: 'Cancelled',
    };
    return labels[status] || status;
  };

  const getStatusConfig = (status: CustomRequestStatus) => {
    const configs: Record<CustomRequestStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'neutral' | 'outline'; icon: React.ReactNode }> = {
      submitted: { label: 'Submitted', variant: 'warning', icon: <Clock className="w-3 h-3" /> },
      quoted: { label: 'Quoted', variant: 'outline', icon: <DollarSign className="w-3 h-3" /> },
      confirmed: { label: 'Confirmed', variant: 'success', icon: <CheckCircle2 className="w-3 h-3" /> },
      in_progress: { label: 'In Progress', variant: 'neutral', icon: <AlertCircle className="w-3 h-3" /> },
      ready: { label: 'Ready', variant: 'success', icon: <CheckCircle2 className="w-3 h-3" /> },
      completed: { label: 'Completed', variant: 'success', icon: <CheckCircle2 className="w-3 h-3" /> },
      cancelled: { label: 'Cancelled', variant: 'error', icon: <XCircle className="w-3 h-3" /> },
    };
    return configs[status] || { label: status, variant: 'neutral', icon: <Clock className="w-3 h-3" /> };
  };

  const handleExport = () => {
    downloadCsv(
      `corecescake-custom-requests-${new Date().toISOString().split('T')[0]}.csv`,
      ['Request ID', 'Customer', 'Email', 'Phone', 'Occasion', 'Description', 'Preferred Date', 'Budget Min', 'Budget Max', 'Flavors', 'Status', 'Quoted Price', 'Admin Notes'],
      filteredRequests.map(request => [
        request.requestId,
        request.customerName,
        request.customerEmail,
        request.customerPhone,
        request.occasion,
        request.description,
        formatDate(request.preferredDate),
        request.budgetMin ?? '',
        request.budgetMax ?? '',
        request.flavorPreferences?.join(', ') || '',
        request.status,
        request.quotedPrice ?? '',
        request.adminNotes || '',
      ])
    );
    toast.success('Export complete', `${filteredRequests.length} custom request(s) exported.`);
  };

  const handleEdit = (request: CustomRequest) => {
    setEditRequest(request);
    setEditForm({
      status: request.status,
      quotedPrice: request.quotedPrice,
      adminNotes: request.adminNotes,
    });
  };

  const handleSaveEdit = async () => {
    if (editRequest) {
      try {
        await updateRequest(editRequest.requestId, editForm);
        toast.success('Request updated', `${editRequest.requestId} has been updated.`);
        setEditRequest(null);
      } catch (error) {
        console.error('Failed to save custom request:', error);
        toast.error('Could not save request', error instanceof Error ? error.message : 'Please try again.');
      }
    }
  };

  const handleStatusChange = async (requestId: string, newStatus: CustomRequestStatus) => {
    try {
      await updateRequest(requestId, { status: newStatus });
      toast.success('Status updated', `Request ${requestId} is now ${getStatusLabel(newStatus)}.`);
    } catch (error) {
      console.error('Failed to update custom request status:', error);
      toast.error('Could not update request', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'requestId',
      header: 'Request ID',
      accessor: (row: CustomRequest) => (
        <span className="font-mono text-body-sm font-medium text-charcoal-900">{row.requestId}</span>
      ),
      width: '120px',
    },
    {
      key: 'customer',
      header: 'Customer',
      accessor: (row: CustomRequest) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.customerName}</p>
          <p className="text-body-sm text-text-muted">{row.customerEmail}</p>
        </div>
      ),
      minWidth: '200px',
    },
    {
      key: 'occasion',
      header: 'Occasion',
      accessor: (row: CustomRequest) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.occasion}</p>
          <p className="text-body-sm text-text-muted line-clamp-1">{row.description}</p>
        </div>
      ),
      minWidth: '200px',
    },
    {
      key: 'details',
      header: 'Details',
      accessor: (row: CustomRequest) => (
        <div className="space-y-1 text-body-sm text-text-muted">
          <p>Budget: {row.budgetMin ? `${formatCurrency(row.budgetMin)} - ${formatCurrency(row.budgetMax || row.budgetMin)}` : 'Not specified'}</p>
          <p>Flavors: {row.flavorPreferences?.join(', ') || 'Not specified'}</p>
          <p>Date: {formatDate(row.preferredDate)}</p>
        </div>
      ),
      minWidth: '220px',
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (row: CustomRequest) => {
        const config = getStatusConfig(row.status);
        return (
          <Badge variant={config.variant} className="gap-1">
            {config.icon}
            {config.label}
          </Badge>
        );
      },
      width: '140px',
    },
    {
      key: 'pricing',
      header: 'Pricing',
      accessor: (row: CustomRequest) => (
        <div className="space-y-1 text-body-sm">
          <p className="font-medium text-charcoal-900">
            {row.quotedPrice ? formatCurrency(row.quotedPrice) : 'Not quoted'}
          </p>
          {row.quotedPrice && row.budgetMax && (
            <p className="text-text-muted">Budget: {formatCurrency(row.budgetMax)}</p>
          )}
        </div>
      ),
      width: '140px',
    },
    {
      key: 'createdAt',
      header: 'Created',
      accessor: (row: CustomRequest) => (
        <span className="text-body-sm text-text-muted">{formatDate(row.createdAt)}</span>
      ),
      width: '140px',
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row: CustomRequest) => (
        <DropdownMenu
          items={[
            { label: 'View Details', value: 'view', icon: <Eye className="w-4 h-4" />, onClick: () => setSelectedRequest(row) },
            { label: 'Edit', value: 'edit', icon: <MoreHorizontal className="w-4 h-4" />, onClick: () => handleEdit(row) },
            { label: row.status === 'submitted' ? 'Send Quote' : row.status === 'quoted' ? 'Confirm Order' : 'Update Status', value: 'status', icon: <MessageSquare className="w-4 h-4" />, onClick: () => {
              const nextStatus: Record<CustomRequestStatus, CustomRequestStatus> = {
                submitted: 'quoted',
                quoted: 'confirmed',
                confirmed: 'in_progress',
                in_progress: 'ready',
                ready: 'completed',
                completed: 'completed',
                cancelled: 'cancelled',
              };
              handleStatusChange(row.requestId, nextStatus[row.status] || row.status);
            }},
            { label: 'Export CSV', value: 'export', icon: <FileText className="w-4 h-4" />, onClick: handleExport },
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
    const total = requests.length;
    const submitted = requests.filter(r => r.status === 'submitted').length;
    const quoted = requests.filter(r => r.status === 'quoted').length;
    const confirmed = requests.filter(r => r.status === 'confirmed').length;
    const inProgress = requests.filter(r => r.status === 'in_progress').length;
    const completed = requests.filter(r => r.status === 'completed').length;
    const totalRevenue = requests
      .filter(r => r.status === 'completed' || r.status === 'confirmed' || r.status === 'in_progress' || r.status === 'ready')
      .reduce((sum, r) => sum + (r.quotedPrice || 0), 0);
    return { total, submitted, quoted, confirmed, inProgress, completed, totalRevenue };
  }, [requests]);

  return (
    <div className="min-h-screen bg-charcoal-50">
      {/* Page Header */}
      <div className="bg-white border-b border-border">
        <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-display-md font-display font-medium text-charcoal-900">
                Custom Requests
              </h1>
              <p className="text-body text-text-muted mt-1">
                Manage and track custom cake orders from inquiry to delivery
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
          <StatCard title="Total Requests" value={stats.total} icon={<FileText className="w-5 h-5" />} color="primary" />
          <StatCard title="Pending Review" value={stats.submitted} icon={<Clock className="w-5 h-5" />} color="warning" />
          <StatCard title="Quoted" value={stats.quoted} icon={<DollarSign className="w-5 h-5" />} color="primary" />
          <StatCard title="In Progress" value={stats.inProgress + stats.confirmed} icon={<AlertCircle className="w-5 h-5" />} color="neutral" />
          <StatCard title="Completed" value={stats.completed} icon={<CheckCircle2 className="w-5 h-5" />} color="success" />
          <StatCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} icon={<DollarSign className="w-5 h-5" />} color="accent" />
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(150px,170px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by ID, customer, occasion..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ search: e.target.value })}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search custom requests"
            />
          </div>

          <Select
            value={filters.status || ''}
            onChange={(e) => setFilters({ status: e.target.value as CustomRequestStatus | '' })}
            options={STATUS_OPTIONS}
            aria-label="Filter by status"
          />

          <Input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => setFilters({ dateFrom: e.target.value, dateTo: e.target.value })}
            className="w-full"
            leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
            aria-label="Filter requests by date"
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
            keyExtractor={(row) => row.requestId}
            selection={{
              selectedKeys: new Set(selectedIds),
              onSelectionChange: (keys) => setSelectedIds(Array.from(keys)),
            }}
            emptyMessage="No custom requests found"
            emptyAction={<p className="text-text-muted">Try adjusting your search or filters</p>}
          />
        </Card>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p className="text-body-sm text-text-muted">
            Showing <span className="font-medium text-charcoal-900">{paginatedItems.length}</span> of{' '}
            <span className="font-medium text-charcoal-900">{totalCount}</span> requests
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

      {/* View Request Modal */}
      <Modal
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        title="Custom Request Details"
        size="lg"
      >
        {selectedRequest && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Request Info</h4>
                <dl className="space-y-3 text-body-sm">
                  <div><dt className="text-text-muted">Request ID</dt><dd className="font-medium">{selectedRequest.requestId}</dd></div>
                  <div><dt className="text-text-muted">Customer</dt><dd className="font-medium">{selectedRequest.customerName}</dd></div>
                  <div><dt className="text-text-muted">Email</dt><dd>{selectedRequest.customerEmail}</dd></div>
                  <div><dt className="text-text-muted">Phone</dt><dd>{selectedRequest.customerPhone}</dd></div>
                  <div><dt className="text-text-muted">Occasion</dt><dd className="font-medium">{selectedRequest.occasion}</dd></div>
                  <div><dt className="text-text-muted">Preferred Date</dt><dd>{formatDate(selectedRequest.preferredDate)}</dd></div>
                  <div><dt className="text-text-muted">Budget</dt><dd>{selectedRequest.budgetMin ? `${formatCurrency(selectedRequest.budgetMin)} - ${formatCurrency(selectedRequest.budgetMax || selectedRequest.budgetMin)}` : 'Not specified'}</dd></div>
                  <div><dt className="text-text-muted">Flavors</dt><dd>{selectedRequest.flavorPreferences?.join(', ') || 'Not specified'}</dd></div>
                </dl>
              </div>
              <div>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Description</h4>
                <p className="text-body-sm text-text-secondary">{selectedRequest.description}</p>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mt-4 mb-3">Pricing</h4>
                <dl className="space-y-3 text-body-sm">
                  <div><dt className="text-text-muted">Quoted Price</dt><dd className="font-medium">{selectedRequest.quotedPrice ? formatCurrency(selectedRequest.quotedPrice) : 'Not quoted'}</dd></div>
                </dl>
              </div>
            </div>
            <div>
              <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Admin Notes</h4>
              <p className="text-body-sm text-text-secondary">{selectedRequest.adminNotes || 'No notes'}</p>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => setSelectedRequest(null)} className="flex-1">
                Close
              </Button>
              <Button onClick={() => handleEdit(selectedRequest!)} className="flex-1">
                Edit
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit Request Modal */}
      <Modal
        isOpen={!!editRequest}
        onClose={() => setEditRequest(null)}
        title="Edit Custom Request"
        size="lg"
      >
        {editRequest && (
          <div className="space-y-4">
            <div>
              <label className="label">Status</label>
              <Select
                value={editForm.status}
                onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as CustomRequestStatus }))}
                options={STATUS_OPTIONS.filter(o => o.value)}
              >
                Status
              </Select>
            </div>
            <div>
              <label className="label">Quoted Price</label>
              <Input
                type="number"
                min="1000"
                max="5000"
                step="1"
                value={editForm.quotedPrice || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, quotedPrice: parseInt(e.target.value) || undefined }))}
                placeholder="Enter quoted price (₱1,000-₱5,000)"
              />
            </div>
            <div>
              <label className="label">Admin Notes</label>
              <Input
                value={editForm.adminNotes || ''}
                onChange={(e) => setEditForm(prev => ({ ...prev, adminNotes: e.target.value }))}
                placeholder="Add admin notes..."
              />
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => setEditRequest(null)} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSaveEdit} className="flex-1">
                Save Changes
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