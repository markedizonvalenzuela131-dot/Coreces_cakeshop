// ============================================================================
// CorecesCake Bakery - Admin Promotions Page
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Tag, Percent, Minus, Gift, Calendar, CheckCircle2, Clock, XCircle, DollarSign, Download, Eye, MoreHorizontal, Copy, RefreshCw, Plus, Trash2, Edit2, X } from 'lucide-react';
import { Button, Input, Select, Badge, DropdownMenu, Modal, Card, Table, Textarea } from '@/components/ui';
import { formatCurrency, formatDate } from '@/lib/utils';
import { containerPage } from '@/styles';
import { toast } from '@/context';
import type { Promotion, PromotionType, PromotionStatus, CustomerSegment } from '@/types';
import { useAdminPromotions } from '@/hooks';
import { downloadCsv } from '@/utils/downloadCsv';

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

function getStatusConfig(status: PromotionStatus) {
  const configs: Record<PromotionStatus, { label: string; variant: 'success' | 'warning' | 'primary' | 'error' | 'neutral' | 'outline'; icon: React.ReactNode }> = {
    active: { label: 'Active', variant: 'success', icon: <CheckCircle2 className="w-3 h-3" /> },
    inactive: { label: 'Inactive', variant: 'warning', icon: <Clock className="w-3 h-3" /> },
    scheduled: { label: 'Scheduled', variant: 'primary', icon: <Calendar className="w-3 h-3" /> },
    expired: { label: 'Expired', variant: 'error', icon: <XCircle className="w-3 h-3" /> },
  };
  return configs[status] || { label: status, variant: 'neutral', icon: <Tag className="w-3 h-3" /> };
}

function getTypeConfig(type: PromotionType) {
  const configs: Record<PromotionType, { label: string; icon: React.ReactNode }> = {
    percentage: { label: 'Percentage', icon: <Percent className="w-4 h-4" /> },
    fixed: { label: 'Fixed Amount', icon: <Minus className="w-4 h-4" /> },
    free_pickup: { label: 'Free Pickup', icon: <Gift className="w-4 h-4" /> },
    bogo: { label: 'BOGO', icon: <Gift className="w-4 h-4" /> },
    bundle: { label: 'Bundle', icon: <Tag className="w-4 h-4" /> },
  };
  return configs[type] || { label: type, icon: <Tag className="w-4 h-4" /> };
}

function formatPromoValue(promo: Promotion): string {
  switch (promo.type) {
    case 'percentage':
      return `${promo.value}% off`;
    case 'fixed':
      return `${formatCurrency(promo.value)} off`;
    case 'free_pickup':
      return 'Free Pickup';
    case 'bogo':
      return `Buy ${promo.value} Get 1 Free`;
    case 'bundle':
      return `${promo.value}% off Bundle`;
    default:
      return '';
  }
}

function formatSegment(segment: CustomerSegment): string {
  const labels: Record<CustomerSegment, string> = {
    new: 'New',
    returning: 'Returning',
    vip: 'VIP',
    all: 'All',
  };
  return labels[segment] || segment;
}

const STATUS_OPTIONS: Array<{ value: PromotionStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'expired', label: 'Expired' },
];

const TYPE_OPTIONS: Array<{ value: PromotionType | ''; label: string }> = [
  { value: '', label: 'All Types' },
  { value: 'percentage', label: 'Percentage' },
  { value: 'fixed', label: 'Fixed Amount' },
  { value: 'free_pickup', label: 'Free Pickup' },
  { value: 'bogo', label: 'BOGO' },
  { value: 'bundle', label: 'Bundle' },
];

const SEGMENT_OPTIONS: Array<{ value: CustomerSegment | ''; label: string }> = [
  { value: '', label: 'All Segments' },
  { value: 'new', label: 'New Customers' },
  { value: 'returning', label: 'Returning' },
  { value: 'vip', label: 'VIP' },
  { value: 'all', label: 'All Customers' },
];

// -----------------------------------------------------------------------------
// Promotions Page
// -----------------------------------------------------------------------------

export function Promotions() {
  const {
    items: promotions,
    filteredItems: filteredPromotions,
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
    create: createPromo,
    update: updatePromo,
    delete: deletePromo,
  } = useAdminPromotions();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedPromo, setSelectedPromo] = useState<Promotion | null>(null);
  const [editPromo, setEditPromo] = useState<Promotion | null>(null);
  const [isCreatePromoModalOpen, setIsCreatePromoModalOpen] = useState(false);
  // Allow string for numeric fields during editing (blank while typing)
  type EditPromotionForm = Omit<Partial<Promotion>, 'value' | 'minOrderAmount' | 'maxDiscountAmount' | 'usageLimit'> & {
    value?: string | number;
    minOrderAmount?: string | number;
    maxDiscountAmount?: string | number;
    usageLimit?: string | number;
  };
  const [editForm, setEditForm] = useState<EditPromotionForm>({});
  const [valueInput, setValueInput] = useState('');
  const [minOrderAmountInput, setMinOrderAmountInput] = useState('');
  const [maxDiscountAmountInput, setMaxDiscountAmountInput] = useState('');
  const [usageLimitInput, setUsageLimitInput] = useState('');

  const handleViewDetails = (promo: Promotion) => {
    setSelectedPromo(promo);
  };

  const handleEdit = (promo: Promotion) => {
    setEditPromo(promo);
    setEditForm({
      code: promo.code,
      name: promo.name,
      description: promo.description,
      type: promo.type,
      value: promo.value,
      minOrderAmount: promo.minOrderAmount ?? 0,
      maxDiscountAmount: promo.maxDiscountAmount ?? 0,
      usageLimit: promo.usageLimit,
      startDate: promo.startDate.split('T')[0],
      endDate: promo.endDate.split('T')[0],
      status: promo.status,
      applicableCategories: promo.applicableCategories,
      applicableProducts: promo.applicableProducts,
      customerSegments: promo.customerSegments,
      isStackable: promo.isStackable,
    });
    setValueInput(String(promo.value));
    setMinOrderAmountInput(promo.minOrderAmount != null ? String(promo.minOrderAmount) : '');
    setMaxDiscountAmountInput(promo.maxDiscountAmount != null ? String(promo.maxDiscountAmount) : '');
    setUsageLimitInput(promo.usageLimit != null ? String(promo.usageLimit) : '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPromo) return;

    const promoType = editForm.type || editPromo.type;
    const promoValue = valueInput === '' ? (editPromo.value ?? 0) : Number(valueInput);
    const minOrderAmount = minOrderAmountInput === '' ? (editPromo.minOrderAmount ?? 0) : Number(minOrderAmountInput);
    const maxDiscountAmount = maxDiscountAmountInput === '' ? (editPromo.maxDiscountAmount ?? 0) : Number(maxDiscountAmountInput);
    const usageLimit = usageLimitInput === '' ? (editPromo.usageLimit ?? 0) : Number(usageLimitInput);

    try {
      await updatePromo(editPromo.promotionId, {
        code: editForm.code || editPromo.code,
        name: editForm.name || editPromo.name,
        description: editForm.description || editPromo.description,
        type: promoType,
        value: promoValue,
        minOrderAmount,
        maxDiscountAmount,
        usageLimit,
        startDate: (editForm.startDate || editPromo.startDate.split('T')[0]) + 'T00:00:00Z',
        endDate: (editForm.endDate || editPromo.endDate.split('T')[0]) + 'T23:59:59Z',
        status: editForm.status || editPromo.status,
        applicableCategories: editForm.applicableCategories || editPromo.applicableCategories,
        applicableProducts: editForm.applicableProducts || editPromo.applicableProducts,
        customerSegments: editForm.customerSegments || editPromo.customerSegments,
        isStackable: editForm.isStackable ?? editPromo.isStackable,
      });
      toast.success('Promotion updated', `${editForm.name || editPromo.name} has been updated.`);
      setEditPromo(null);
    } catch (err) {
      toast.error('Failed to update promotion', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();

    const promoType = editForm.type || 'percentage';
    const promoValue = valueInput === '' ? 0 : Number(valueInput);
    const minOrderAmount = minOrderAmountInput === '' ? 0 : Number(minOrderAmountInput);
    const maxDiscountAmount = maxDiscountAmountInput === '' ? 0 : Number(maxDiscountAmountInput);
    const usageLimit = usageLimitInput === '' ? 0 : Number(usageLimitInput);

    try {
      const newPromo = {
        code: editForm.code || '',
        name: editForm.name || '',
        description: editForm.description || '',
        type: promoType,
        value: promoValue,
        minOrderAmount,
        maxDiscountAmount,
        usageLimit,
        startDate: (editForm.startDate || new Date().toISOString().split('T')[0]) + 'T00:00:00Z',
        endDate: (editForm.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]) + 'T23:59:59Z',
        status: editForm.status || 'active',
        applicableCategories: editForm.applicableCategories || [],
        applicableProducts: editForm.applicableProducts || [],
        customerSegments: editForm.customerSegments || ['all'],
        isStackable: editForm.isStackable ?? false,
      };

      await createPromo(newPromo);
      toast.success('Promotion created', `${newPromo.name} has been created.`);
      setIsCreatePromoModalOpen(false);
    } catch (err) {
      toast.error('Failed to create promotion', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleExport = () => {
    downloadCsv(
      `corecescake-promotions-${new Date().toISOString().split('T')[0]}.csv`,
      ['Promotion ID', 'Code', 'Name', 'Description', 'Type', 'Value', 'Minimum Order (PHP)', 'Maximum Discount (PHP)', 'Usage Limit', 'Usage Count', 'Start Date', 'End Date', 'Status'],
      filteredPromotions.map(promotion => [
        promotion.promotionId,
        promotion.code,
        promotion.name,
        promotion.description,
        promotion.type,
        promotion.value,
        promotion.minOrderAmount ?? '',
        promotion.maxDiscountAmount ?? '',
        promotion.usageLimit ?? '',
        promotion.usageCount,
        formatDate(promotion.startDate),
        formatDate(promotion.endDate),
        promotion.status,
      ])
    );
    toast.success('Export complete', `${filteredPromotions.length} promotion(s) exported.`);
  };

  const handleStatusChange = async (promotionId: string, newStatus: PromotionStatus) => {
    try {
      await updatePromo(promotionId, { status: newStatus });
      toast.success('Status updated', `Promotion is now ${newStatus}.`);
    } catch (err) {
      toast.error('Failed to update status', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleDuplicate = async (promo: Promotion) => {
    try {
      const newPromo: Omit<Promotion, 'promotionId' | 'createdAt' | 'updatedAt' | 'usageCount'> = {
        ...promo,
        code: promo.code + '_COPY',
        name: promo.name + ' (Copy)',
      };
      await createPromo(newPromo);
      toast.success('Promotion duplicated', `${promo.name} has been copied.`);
    } catch (err) {
      toast.error('Failed to duplicate promotion', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleDelete = async (promotionId: string) => {
    if (!window.confirm('Are you sure you want to delete this promotion?')) return;
    try {
      await deletePromo(promotionId);
      toast.success('Promotion deleted');
    } catch (err) {
      toast.error('Failed to delete promotion', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleCopyCode = async (code: string) => {
    if (!navigator.clipboard?.writeText) {
      toast.error('Clipboard unavailable', 'Copying promotion codes requires a secure browser context.');
      return;
    }
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Code copied', `${code} is ready to paste.`);
    } catch {
      toast.error('Copy failed', 'The browser did not allow access to the clipboard.');
    }
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'promotionId',
      header: 'Promo ID',
      accessor: (row: Promotion) => (
        <span className="font-mono text-body-sm font-medium text-charcoal-900">{row.promotionId}</span>
      ),
      width: '120px',
    },
    {
      key: 'code',
      header: 'Code',
      accessor: (row: Promotion) => (
        <div className="flex items-center gap-2">
          <span className="font-mono text-body-sm font-medium text-charcoal-900 bg-charcoal-50 px-2 py-1 rounded">{row.code}</span>
          <button onClick={() => handleCopyCode(row.code)} className="text-charcoal-400 hover:text-primary" title="Copy code" aria-label={`Copy ${row.code}`}>
            <Copy className="w-4 h-4" />
          </button>
        </div>
      ),
      width: '140px',
    },
    {
      key: 'name',
      header: 'Name',
      accessor: (row: Promotion) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.name}</p>
          <p className="text-body-sm text-text-muted line-clamp-1">{row.description}</p>
        </div>
      ),
      minWidth: '200px',
    },
    {
      key: 'type',
      header: 'Type',
      accessor: (row: Promotion) => {
        const config = getTypeConfig(row.type);
        return (
          <div className="flex items-center gap-2">
            <span className="text-charcoal-400">{config.icon}</span>
            <Badge variant="outline">{config.label}</Badge>
          </div>
        );
      },
      width: '140px',
    },
    {
      key: 'value',
      header: 'Value',
      accessor: (row: Promotion) => (
        <div className="font-medium text-charcoal-900">{formatPromoValue(row)}</div>
      ),
      width: '120px',
    },
    {
      key: 'segments',
      header: 'Segments',
      accessor: (row: Promotion) => (
        <div className="flex flex-wrap gap-1">
          {row.customerSegments?.map(s => (
            <Badge key={s} variant="outline" className="text-body-xs">{formatSegment(s)}</Badge>
          ))}
        </div>
      ),
      width: '140px',
    },
    {
      key: 'usage',
      header: 'Usage',
      accessor: (row: Promotion) => (
        <div className="text-center">
          <p className="font-medium text-charcoal-900">{row.usageCount} / {row.usageLimit || '∞'}</p>
          <div className="w-24 h-2 bg-charcoal-100 rounded-full mx-auto mt-1 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: row.usageLimit ? `${Math.min(100, (row.usageCount / row.usageLimit) * 100)}%` : '0%' }}
            />
          </div>
          <p className="text-caption text-text-muted mt-1">{row.usageLimit ? `${Math.round((row.usageCount / row.usageLimit) * 100)}% used` : 'Unlimited'}</p>
        </div>
      ),
      width: '120px',
    },
    {
      key: 'dates',
      header: 'Validity',
      accessor: (row: Promotion) => (
        <div className="text-body-sm">
          <p className="text-charcoal-900">
            <Calendar className="w-3 h-3 inline mr-1" />
            {formatDate(row.startDate)} - {formatDate(row.endDate)}
          </p>
          <p className="text-text-muted">
            {new Date(row.endDate) < new Date() ? 'Ended' : new Date(row.startDate) > new Date() ? 'Not started' : 'Active'}
          </p>
        </div>
      ),
      width: '160px',
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (row: Promotion) => {
        const config = getStatusConfig(row.status);
        return (
          <Badge variant={config.variant} className="gap-1">
            {config.icon}
            {config.label}
          </Badge>
        );
      },
      width: '130px',
    },
    {
      key: 'stackable',
      header: 'Stackable',
      accessor: (row: Promotion) => (
        <span className={row.isStackable ? 'text-green-600' : 'text-charcoal-400'}>
          {row.isStackable ? 'Yes' : 'No'}
        </span>
      ),
      width: '100px',
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row: Promotion) => (
        <DropdownMenu
          items={[
            { label: 'View Details', value: 'view', icon: <Eye className="w-4 h-4" />, onClick: () => handleViewDetails(row) },
            { label: 'Edit', value: 'edit', icon: <Edit2 className="w-4 h-4" />, onClick: () => handleEdit(row) },
            { label: 'Duplicate', value: 'duplicate', icon: <Plus className="w-4 h-4" />, onClick: () => handleDuplicate(row) },
            { label: row.status === 'active' ? 'Deactivate' : 'Activate', value: 'toggle-status', icon: <Clock className="w-4 h-4" />, onClick: () => handleStatusChange(row.promotionId, row.status === 'active' ? 'inactive' : 'active') },
            { label: 'Delete', value: 'delete', icon: <Trash2 className="w-4 h-4" />, onClick: () => handleDelete(row.promotionId), dangerous: true },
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
    const total = promotions.length;
    const active = promotions.filter(p => p.status === 'active').length;
    const scheduled = promotions.filter(p => p.status === 'scheduled').length;
    const inactive = promotions.filter(p => p.status === 'inactive').length;
    const expired = promotions.filter(p => p.status === 'expired').length;
    const totalUsage = promotions.reduce((sum, p) => sum + p.usageCount, 0);
    return { total, active, scheduled, inactive, expired, totalUsage };
  }, [promotions]);

  return (
    <div className="min-h-screen bg-charcoal-50">
      {/* Page Header */}
      <div className="bg-white border-b border-border">
        <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-display-md font-display font-medium text-charcoal-900">
                Promotions
              </h1>
              <p className="text-body text-text-muted mt-1">
                Create and manage discount codes, offers, and promotional campaigns
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
                Export
              </Button>
              <Button variant="outline" leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />} onClick={() => refresh()} disabled={isLoading}>
                Refresh
              </Button>
              <Button
                size="icon"
                className="h-11 w-11"
                aria-label="Create Promotion"
                title="Create Promotion"
                onClick={() => {
                setEditForm({
                  code: '',
                  name: '',
                  description: '',
                  type: 'percentage',
                  value: 10,
                  minOrderAmount: '',
                  maxDiscountAmount: '',
                  usageLimit: '',
                  startDate: new Date().toISOString().split('T')[0],
                  endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                  status: 'active',
                  applicableCategories: [],
                  applicableProducts: [],
                  customerSegments: ['all'],
                  isStackable: false,
                });
                setValueInput('10');
                setMinOrderAmountInput('');
                setMaxDiscountAmountInput('');
                setUsageLimitInput('');
                setEditPromo(null);
                setIsCreatePromoModalOpen(true);
              }}>
                <Plus className="w-5 h-5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Total Promotions" value={stats.total} icon={<Tag className="w-5 h-5" />} color="primary" />
          <StatCard title="Active" value={stats.active} icon={<CheckCircle2 className="w-5 h-5" />} color="success" />
          <StatCard title="Scheduled" value={stats.scheduled} icon={<Calendar className="w-5 h-5" />} color="primary" />
          <StatCard title="Inactive" value={stats.inactive} icon={<Clock className="w-5 h-5" />} color="warning" />
          <StatCard title="Expired" value={stats.expired} icon={<XCircle className="w-5 h-5" />} color="error" />
          <StatCard title="Total Usage" value={stats.totalUsage} icon={<Tag className="w-5 h-5" />} color="accent" />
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(150px,170px)_minmax(140px,160px)_minmax(140px,160px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by code, name, description..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ search: e.target.value })}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search promotions"
            />
          </div>

          <Select
            value={filters.status || ''}
            onChange={(e) => setFilters({ status: e.target.value as PromotionStatus | '' })}
            options={STATUS_OPTIONS}
            aria-label="Filter by status"
          />

          <Select
            value={filters.type || ''}
            onChange={(e) => setFilters({ type: e.target.value as PromotionType | '' })}
            options={TYPE_OPTIONS}
            aria-label="Filter by type"
          />

          <Select
            value={filters.segment || ''}
            onChange={(e) => setFilters({ segment: e.target.value as CustomerSegment | '' })}
            options={SEGMENT_OPTIONS}
            aria-label="Filter by customer segment"
          />

          <Input
            type="date"
            value={filters.dateFrom || ''}
            onChange={(e) => setFilters({ dateFrom: e.target.value, dateTo: e.target.value })}
            className="w-full"
            leftIcon={<Calendar className="h-4 w-4" aria-hidden="true" />}
            aria-label="Filter promotions by date"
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
            keyExtractor={(row) => row.promotionId}
            selection={{
              selectedKeys: new Set(selectedIds),
              onSelectionChange: (keys) => setSelectedIds(Array.from(keys)),
            }}
            emptyMessage="No promotions found"
            emptyAction={<p className="text-text-muted">Try adjusting your search or filters</p>}
          />
        </Card>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p className="text-body-sm text-text-muted">
            Showing <span className="font-medium text-charcoal-900">{paginatedItems.length}</span> of{' '}
            <span className="font-medium text-charcoal-900">{totalCount}</span> promotions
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

      {/* View Promotion Details Modal */}
      <Modal
        isOpen={!!selectedPromo}
        onClose={() => setSelectedPromo(null)}
        title="Promotion Details"
        size="lg"
      >
        {selectedPromo && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Promotion Info</h4>
                <dl className="space-y-3 text-body-sm">
                  <div><dt className="text-text-muted">Promotion ID</dt><dd className="font-medium">{selectedPromo.promotionId}</dd></div>
                  <div><dt className="text-text-muted">Code</dt><dd className="font-mono bg-charcoal-50 px-2 py-1 rounded">{selectedPromo.code}</dd></div>
                  <div><dt className="text-text-muted">Name</dt><dd className="font-medium">{selectedPromo.name}</dd></div>
                  <div><dt className="text-text-muted">Description</dt><dd>{selectedPromo.description}</dd></div>
                  <div><dt className="text-text-muted">Type</dt><dd><Badge variant="outline">{getTypeConfig(selectedPromo.type).label}</Badge></dd></div>
                  <div><dt className="text-text-muted">Value</dt><dd className="font-medium">{formatPromoValue(selectedPromo)}</dd></div>
                  <div><dt className="text-text-muted">Min Order</dt><dd>{selectedPromo.minOrderAmount ? formatCurrency(selectedPromo.minOrderAmount) : 'No minimum'}</dd></div>
                  <div><dt className="text-text-muted">Max Discount</dt><dd>{selectedPromo.maxDiscountAmount ? formatCurrency(selectedPromo.maxDiscountAmount) : 'No limit'}</dd></div>
                  <div><dt className="text-text-muted">Usage Limit</dt><dd>{selectedPromo.usageLimit || 'Unlimited'}</dd></div>
                  <div><dt className="text-text-muted">Stackable</dt><dd>{selectedPromo.isStackable ? 'Yes' : 'No'}</dd></div>
                </dl>
              </div>
              <div>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mb-3">Dates & Status</h4>
                <dl className="space-y-3 text-body-sm">
                  <div>
                    <dt className="text-text-muted">Status</dt>
                    <dd>
                      <Badge variant={getStatusConfig(selectedPromo.status).variant} className="gap-1">
                        {getStatusConfig(selectedPromo.status).icon}
                        {getStatusConfig(selectedPromo.status).label}
                      </Badge>
                    </dd>
                  </div>
                  <div><dt className="text-text-muted">Start Date</dt><dd>{formatDate(selectedPromo.startDate)}</dd></div>
                  <div><dt className="text-text-muted">End Date</dt><dd>{formatDate(selectedPromo.endDate)}</dd></div>
                  <div><dt className="text-text-muted">Created</dt><dd>{formatDate(selectedPromo.createdAt)}</dd></div>
                  <div><dt className="text-text-muted">Updated</dt><dd>{formatDate(selectedPromo.updatedAt)}</dd></div>
                </dl>
                <h4 className="text-heading-sm font-medium text-charcoal-900 mt-4 mb-3">Targeting</h4>
                <dl className="space-y-3 text-body-sm">
                  <div><dt className="text-text-muted">Categories</dt><dd>{selectedPromo.applicableCategories?.length ? selectedPromo.applicableCategories.join(', ') : 'All'}</dd></div>
                  <div><dt className="text-text-muted">Products</dt><dd>{selectedPromo.applicableProducts?.length ? selectedPromo.applicableProducts.join(', ') : 'All'}</dd></div>
                  <div><dt className="text-text-muted">Customer Segments</dt><dd>
                    <div className="flex flex-wrap gap-1">
                      {selectedPromo.customerSegments?.map(s => (
                        <Badge key={s} variant="outline" className="text-body-xs">{formatSegment(s)}</Badge>
                      ))}
                    </div>
                  </dd></div>
                </dl>
              </div>
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => setSelectedPromo(null)} className="flex-1">
                Close
              </Button>
              <Button onClick={() => { handleEdit(selectedPromo!); setSelectedPromo(null); }} className="flex-1">
                Edit
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Edit/Create Promotion Modal */}
      <Modal
        isOpen={!!editPromo || isCreatePromoModalOpen}
        onClose={() => {
          setEditPromo(null);
          setIsCreatePromoModalOpen(false);
        }}
        title={editPromo ? 'Edit Promotion' : 'Create Promotion'}
        size="xl"
      >
        {editPromo ? (
          <form onSubmit={handleSaveEdit} className="space-y-6 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="code" className="label">Promo Code *</label>
                <Input
                  id="code"
                  value={editForm.code}
                  onChange={(e) => setEditForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g., WELCOME10"
                  required
                  maxLength={20}
                />
              </div>
              <div>
                <label htmlFor="name" className="label">Promotion Name *</label>
                <Input
                  id="name"
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Welcome Discount"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="description" className="label">Description</label>
              <Textarea
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the promotion for customers..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Type *</label>
                <Select
                  value={editForm.type}
                  onChange={(e) => setEditForm(prev => ({ ...prev, type: e.target.value as PromotionType }))}
                  options={TYPE_OPTIONS.filter(o => o.value)}
                  required
                >
                  Type
                </Select>
              </div>
              <div>
                <label className="label">Value *</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  value={valueInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    const isIntegerType = editForm.type === 'percentage' || editForm.type === 'bogo' || editForm.type === 'bundle';
                    const filtered = isIntegerType
                      ? val.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '')
                      : val.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '').replace(/\.{2,}/g, '.');
                    setValueInput(filtered);
                  }}
                  placeholder={editForm.type === 'percentage' ? '10' : editForm.type === 'bogo' ? '1' : '100'}
                  required
                  aria-label={editForm.type === 'percentage' || editForm.type === 'bogo' || editForm.type === 'bundle' ? 'Percentage or count as whole number' : 'Fixed amount with up to 2 decimals'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="label">Min Order Amount</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  value={minOrderAmountInput}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '').replace(/\.{2,}/g, '.');
                    setMinOrderAmountInput(filtered);
                  }}
                  placeholder="0"
                  aria-label="Minimum order amount with up to 2 decimals"
                />
              </div>
              <div>
                <label className="label">Max Discount Amount</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  value={maxDiscountAmountInput}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '').replace(/\.{2,}/g, '.');
                    setMaxDiscountAmountInput(filtered);
                  }}
                  placeholder="0 (no limit)"
                  aria-label="Maximum discount amount with up to 2 decimals"
                />
              </div>
              <div>
                <label className="label">Usage Limit</label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={usageLimitInput}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                    setUsageLimitInput(filtered);
                  }}
                  placeholder="0 (unlimited)"
                  aria-label="Usage limit as whole number"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Customer Segments</label>
                <Select
                  value={editForm.customerSegments?.join(',') || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, customerSegments: (e.target.value ? e.target.value.split(',') : ['all']) as CustomerSegment[] }))}
                  options={SEGMENT_OPTIONS}
                >
                  Segments
                </Select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.isStackable}
                    onChange={(e) => setEditForm(prev => ({ ...prev, isStackable: e.target.checked }))}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <span className="text-body-sm text-charcoal-700">Stackable with other promotions</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Start Date *</label>
                <Input
                  type="date"
                  value={editForm.startDate}
                  onChange={(e) => setEditForm(prev => ({ ...prev, startDate: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label">End Date *</label>
                <Input
                  type="date"
                  value={editForm.endDate}
                  onChange={(e) => setEditForm(prev => ({ ...prev, endDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Status</label>
              <Select
                value={editForm.status}
                onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as PromotionStatus }))}
                options={STATUS_OPTIONS.filter(o => o.value)}
              >
                Status
              </Select>
            </div>

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" type="button" onClick={() => {
                  setEditPromo(null);
                  setIsCreatePromoModalOpen(false);
                }} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Update Promotion
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreatePromo} className="space-y-6 pt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="code" className="label">Promo Code *</label>
                <Input
                  id="code"
                  value={editForm.code}
                  onChange={(e) => setEditForm(prev => ({ ...prev, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g., WELCOME10"
                  required
                  maxLength={20}
                />
              </div>
              <div>
                <label htmlFor="name" className="label">Promotion Name *</label>
                <Input
                  id="name"
                  value={editForm.name}
                  onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Welcome Discount"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="description" className="label">Description</label>
              <Textarea
                id="description"
                value={editForm.description}
                onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe the promotion for customers..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Type *</label>
                <Select
                  value={editForm.type}
                  onChange={(e) => setEditForm(prev => ({ ...prev, type: e.target.value as PromotionType }))}
                  options={TYPE_OPTIONS.filter(o => o.value)}
                  required
                >
                  Type
                </Select>
              </div>
              <div>
                <label className="label">Value *</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  value={valueInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    const isIntegerType = editForm.type === 'percentage' || editForm.type === 'bogo' || editForm.type === 'bundle';
                    const filtered = isIntegerType
                      ? val.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '')
                      : val.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '').replace(/\.{2,}/g, '.');
                    setValueInput(filtered);
                  }}
                  placeholder={editForm.type === 'percentage' ? '10' : editForm.type === 'bogo' ? '1' : '100'}
                  required
                  aria-label={editForm.type === 'percentage' || editForm.type === 'bogo' || editForm.type === 'bundle' ? 'Percentage or count as whole number' : 'Fixed amount with up to 2 decimals'}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="label">Min Order Amount</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  value={minOrderAmountInput}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '').replace(/\.{2,}/g, '.');
                    setMinOrderAmountInput(filtered);
                  }}
                  placeholder="0"
                  aria-label="Minimum order amount with up to 2 decimals"
                />
              </div>
              <div>
                <label className="label">Max Discount Amount</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  pattern="[0-9]*\.?[0-9]*"
                  value={maxDiscountAmountInput}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/[^0-9.]/g, '').replace(/^0+(?=\d)/, '').replace(/\.{2,}/g, '.');
                    setMaxDiscountAmountInput(filtered);
                  }}
                  placeholder="0 (no limit)"
                  aria-label="Maximum discount amount with up to 2 decimals"
                />
              </div>
              <div>
                <label className="label">Usage Limit</label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={usageLimitInput}
                  onChange={(e) => {
                    const filtered = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                    setUsageLimitInput(filtered);
                  }}
                  placeholder="0 (unlimited)"
                  aria-label="Usage limit as whole number"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Customer Segments</label>
                <Select
                  value={editForm.customerSegments?.join(',') || ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, customerSegments: (e.target.value ? e.target.value.split(',') : ['all']) as CustomerSegment[] }))}
                  options={SEGMENT_OPTIONS}
                >
                  Segments
                </Select>
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editForm.isStackable}
                    onChange={(e) => setEditForm(prev => ({ ...prev, isStackable: e.target.checked }))}
                    className="w-4 h-4 rounded border-border text-primary focus:ring-primary"
                  />
                  <span className="text-body-sm text-charcoal-700">Stackable with other promotions</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="label">Start Date *</label>
                <Input
                  type="date"
                  value={editForm.startDate}
                  onChange={(e) => setEditForm(prev => ({ ...prev, startDate: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label">End Date *</label>
                <Input
                  type="date"
                  value={editForm.endDate}
                  onChange={(e) => setEditForm(prev => ({ ...prev, endDate: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Status</label>
              <Select
                value={editForm.status}
                onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as PromotionStatus }))}
                options={STATUS_OPTIONS.filter(o => o.value)}
              >
                Status
              </Select>
            </div>

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" type="button" onClick={() => {
                  setEditPromo(null);
                  setIsCreatePromoModalOpen(false);
                }} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1">
                Create Promotion
              </Button>
            </div>
          </form>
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