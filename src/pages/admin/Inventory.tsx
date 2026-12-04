// ============================================================================
// CorecesCake Bakery - Admin Inventory Page
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, MinusCircle, Plus, PlusCircle, Download, RefreshCw, Package, RotateCcw, MoreHorizontal, Eye, History, Trash2, X } from 'lucide-react';
import { Button, Input, Select, Badge, DropdownMenu, Modal, ConfirmModal, Card, Table } from '@/components/ui';
import { formatCurrency, formatDate, cn } from '@/lib/utils';
import { containerPage } from '@/styles';
import { toast } from '@/context';
import type { InventoryItem, InventoryStatus } from '@/types';
import { useAdminInventory } from '@/hooks';
import { downloadCsv } from '@/utils/downloadCsv';
import { getCollection } from '@/services/collectionService';

const STATUS_OPTIONS: Array<{ value: InventoryStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
  { value: 'discontinued', label: 'Discontinued' },
];

interface InventoryHistoryEntry {
  id: string;
  inventoryId: string;
  productName: string;
  action: 'Restock' | 'Stock adjustment';
  previousStock: number;
  newStock: number;
  reason?: string;
  createdAt: string;
}

// -----------------------------------------------------------------------------
// Inventory Page
// -----------------------------------------------------------------------------

export function Inventory() {
  const {
    items: inventory,
    filteredItems: filteredInventory,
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
    create: createItem,
    update: updateItem,
    updateMany: updateItems,
    delete: deleteItem,
  } = useAdminInventory();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [editForm, setEditForm] = useState<Partial<InventoryItem>>({});
  const [currentStockInput, setCurrentStockInput] = useState('');
  const [reorderLevelInput, setReorderLevelInput] = useState('');
  const [maxStockLevelInput, setMaxStockLevelInput] = useState('');
  const [unitCostInput, setUnitCostInput] = useState('');
  const [editMode, setEditMode] = useState<'restock' | 'adjust'>('adjust');
  const [historyItem, setHistoryItem] = useState<InventoryItem | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<InventoryItem | null>(null);
  const [isCreatingItem, setIsCreatingItem] = useState(false);
  const [inventoryHistory, setInventoryHistory] = useState<InventoryHistoryEntry[]>([]);

  useEffect(() => {
    if (!historyItem) return;
    let active = true;
    getCollection<InventoryHistoryEntry>('inventory-history')
      .then(entries => {
        if (active) setInventoryHistory(entries);
      })
      .catch(error => {
        if (active) {
          toast.error(
            'Could not load stock history',
            error instanceof Error ? error.message : 'Please try again.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [historyItem]);

  const categoryOptions = useMemo(() => [
    { value: '', label: 'All Categories' },
    ...Array.from(new Set(inventory.map(item => item.categoryName).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b))
      .map(category => ({ value: category, label: category })),
  ], [inventory]);

  const getStatusConfig = (status: InventoryStatus) => {
    const configs: Record<InventoryStatus, { label: string; variant: 'success' | 'warning' | 'error' | 'neutral' | 'outline'; icon: React.ReactNode }> = {
      in_stock: { label: 'In Stock', variant: 'success', icon: <CheckCircle2 className="w-3 h-3" /> },
      low_stock: { label: 'Low Stock', variant: 'warning', icon: <AlertTriangle className="w-3 h-3" /> },
      out_of_stock: { label: 'Out of Stock', variant: 'error', icon: <MinusCircle className="w-3 h-3" /> },
      discontinued: { label: 'Discontinued', variant: 'neutral', icon: <Trash2 className="w-3 h-3" /> },
    };
    return configs[status] || { label: status, variant: 'neutral', icon: <Package className="w-3 h-3" /> };
  };

  const handleRestock = (item: InventoryItem) => {
    if (item.currentStock >= item.maxStockLevel) {
      toast.info('Stock is at maximum', `${item.productName} has reached its maximum stock level.`);
      return;
    }
    setIsCreatingItem(false);
    setEditMode('restock');
    setEditItem(item);
    setEditForm({
      currentStock: Math.min(item.currentStock + 10, item.maxStockLevel),
      reorderLevel: item.reorderLevel,
      maxStockLevel: item.maxStockLevel,
    });
    setCurrentStockInput(String(Math.min(item.currentStock + 10, item.maxStockLevel)));
    setReorderLevelInput(String(item.reorderLevel));
    setMaxStockLevelInput(String(item.maxStockLevel));
    setUnitCostInput(String(Math.trunc(item.unitCost)));
  };

  const handleAdjust = (item: InventoryItem) => {
    setIsCreatingItem(false);
    setEditMode('adjust');
    setEditItem(item);
    setEditForm({
      currentStock: item.currentStock,
      reorderLevel: item.reorderLevel,
      maxStockLevel: item.maxStockLevel,
    });
    setCurrentStockInput(String(item.currentStock));
    setReorderLevelInput(String(item.reorderLevel));
    setMaxStockLevelInput(String(item.maxStockLevel));
    setUnitCostInput(String(Math.trunc(item.unitCost)));
  };

  const handleAddItem = () => {
    setIsCreatingItem(true);
    setEditMode('adjust');
    setUnitCostInput('');
    setCurrentStockInput('');
    setReorderLevelInput('');
    setMaxStockLevelInput('');
    setEditItem({
      inventoryId: '',
      productId: '',
      productName: '',
      categoryName: 'Ingredients',
      currentStock: 0,
      reservedStock: 0,
      availableStock: 0,
      reorderLevel: 5,
      maxStockLevel: 50,
      unitCost: 0,
      lastRestocked: new Date().toISOString(),
      status: 'out_of_stock',
    });
    setEditForm({
      productName: '',
      categoryName: 'Ingredients',
      currentStock: 0,
      reorderLevel: 5,
      maxStockLevel: 50,
    });
  };

  const handleSaveEdit = async () => {
    if (!editItem) return;
    if (isCreatingItem && !editForm.productName?.trim()) {
      toast.error('Product name required', 'Enter a name for this inventory item.');
      return;
    }
    const currentStock = currentStockInput === '' ? (editItem.currentStock ?? 0) : Number(currentStockInput);
    const reorderLevel = reorderLevelInput === '' ? (editItem.reorderLevel ?? 5) : Number(reorderLevelInput);
    const maxStockLevel = maxStockLevelInput === '' ? (editItem.maxStockLevel ?? 50) : Number(maxStockLevelInput);
    const unitCost = unitCostInput === '' ? 0 : Number(unitCostInput);
    if (![currentStock, reorderLevel, maxStockLevel, unitCost].every(Number.isFinite) ||
      ![currentStock, reorderLevel, maxStockLevel, unitCost].every(Number.isInteger) ||
      currentStock < editItem.reservedStock || reorderLevel < 0 || currentStock < 0 ||
      maxStockLevel < currentStock || unitCost < 0) {
      toast.error('Invalid inventory values', 'Stock must cover reserved units and stay within the configured maximum.');
      return;
    }
    const updatedAt = new Date().toISOString();
    const reservedStock = isCreatingItem ? 0 : editItem.reservedStock;
    const availableStock = currentStock - reservedStock;
    const nextStatus: InventoryStatus = editItem.status === 'discontinued'
      ? 'discontinued'
      : currentStock === 0
        ? 'out_of_stock'
        : availableStock <= reorderLevel
          ? 'low_stock'
          : 'in_stock';

    if (isCreatingItem) {
      const newItem: InventoryItem = {
        ...editItem,
        ...editForm,
        inventoryId: `INV-${Date.now().toString(36).toUpperCase()}`,
        productId: `INV-PRODUCT-${Date.now().toString(36).toUpperCase()}`,
        productName: editForm.productName?.trim() || '',
        categoryName: editForm.categoryName?.trim() || 'Ingredients',
        currentStock,
        reservedStock,
        availableStock,
        reorderLevel,
        maxStockLevel,
        unitCost,
        lastRestocked: currentStock > 0 ? updatedAt : editItem.lastRestocked,
        status: currentStock === 0 ? 'out_of_stock' : availableStock <= reorderLevel ? 'low_stock' : 'in_stock',
      };
      try {
        await createItem(newItem);
        toast.success('Inventory item added', `${newItem.productName} was added.`);
        setEditItem(null);
        setIsCreatingItem(false);
      } catch (err) {
        toast.error('Failed to add item', err instanceof Error ? err.message : 'Unknown error');
      }
      return;
    }

    try {
      await updateItem(editItem.inventoryId, {
        currentStock,
        availableStock,
        reorderLevel,
        maxStockLevel,
        unitCost,
        status: nextStatus,
        lastRestocked: editMode === 'restock' && currentStock > editItem.currentStock ? updatedAt : editItem.lastRestocked,
      });

      toast.success('Inventory updated', `${editItem.productName} has been updated.`);
      setEditItem(null);
    } catch (err) {
      toast.error('Failed to update item', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleDeleteItem = async () => {
    if (!deleteConfirm) return;
    try {
      await deleteItem(deleteConfirm.inventoryId);
      toast.success('Inventory item archived', `${deleteConfirm.productName} was removed from the active list.`);
      setDeleteConfirm(null);
    } catch (err) {
      toast.error('Failed to delete item', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleBulkStatus = async (status: InventoryStatus) => {
    const updatesById: Record<string, Partial<InventoryItem>> = {};
    selectedIds.forEach((id) => {
      const item = inventory.find(i => i.inventoryId === id);
      if (!item) return;
      if (status === 'discontinued') {
        updatesById[id] = { status: 'discontinued' };
      } else {
        const availableStock = item.currentStock - item.reservedStock;
        const stockStatus: InventoryStatus = item.currentStock === 0
          ? 'out_of_stock'
          : availableStock <= item.reorderLevel ? 'low_stock' : 'in_stock';
        updatesById[id] = { availableStock, status: stockStatus };
      }
    });
    try {
      await updateItems(updatesById);
    } catch (error) {
      toast.error('Inventory update failed', error instanceof Error ? error.message : 'Unknown error');
      return;
    }
    toast.success('Inventory updated', `${selectedIds.length} item(s) updated.`);
    setSelectedIds([]);
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Archive ${selectedIds.length} selected inventory item(s)? Their stock history will be retained.`)) return;
    try {
      await deleteItem(selectedIds);
      toast.success('Inventory items archived', `${selectedIds.length} item(s) were removed from the active list.`);
      setSelectedIds([]);
    } catch (err) {
      toast.error('Failed to delete inventory items', err instanceof Error ? err.message : 'Unknown error');
    }
  };

  const handleExport = () => {
    downloadCsv(
      `corecescake-inventory-${new Date().toISOString().split('T')[0]}.csv`,
      ['Inventory ID', 'Product', 'Category', 'Current Stock', 'Reserved', 'Available', 'Reorder Level', 'Maximum Stock', 'Unit Cost', 'Status'],
      filteredInventory.map(item => [
        item.inventoryId,
        item.productName,
        item.categoryName,
        item.currentStock,
        item.reservedStock,
        item.availableStock,
        item.reorderLevel,
        item.maxStockLevel,
        item.unitCost,
        item.status,
      ])
    );
    toast.success('Export complete', `${filteredInventory.length} inventory item(s) exported.`);
  };

  // Table columns
  const columns = useMemo(() => [
    {
      key: 'inventoryId',
      header: 'Inventory ID',
      accessor: (row: InventoryItem) => (
        <span className="font-mono text-body-sm font-medium text-charcoal-900">{row.inventoryId}</span>
      ),
      width: '120px',
    },
    {
      key: 'product',
      header: 'Product',
      accessor: (row: InventoryItem) => (
        <div>
          <p className="font-medium text-charcoal-900">{row.productName}</p>
          <p className="text-body-sm text-text-muted">{row.categoryName}</p>
        </div>
      ),
      minWidth: '200px',
    },
    {
      key: 'stock',
      header: 'Stock Levels',
      accessor: (row: InventoryItem) => (
        <div className="space-y-1 text-body-sm">
          <div className="flex items-center gap-2">
            <span className="font-medium text-charcoal-900">{row.currentStock}</span>
            <span className="text-text-muted">/</span>
            <span className="text-text-muted">{row.maxStockLevel}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-text-muted">Available:</span>
            <span className={cn('font-medium', row.availableStock <= 0 ? 'text-red-600' : row.availableStock <= row.reorderLevel ? 'text-warm-500' : 'text-green-600')}>
              {row.availableStock}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-text-muted">Reserved:</span>
            <span className="font-medium text-charcoal-900">{row.reservedStock}</span>
          </div>
          <div className="w-full h-2 bg-charcoal-100 rounded-full overflow-hidden mt-1">
            <div
              className={cn('h-full rounded-full transition-all', row.status === 'out_of_stock' ? 'bg-red-500' : row.status === 'low_stock' ? 'bg-warm-500' : 'bg-green-500')}
              style={{ width: `${Math.min(100, (row.currentStock / row.maxStockLevel) * 100)}%` }}
            />
          </div>
        </div>
      ),
      width: '180px',
    },
    {
      key: 'reorderLevel',
      header: 'Reorder Level',
      accessor: (row: InventoryItem) => (
        <div className="text-center">
          <p className="font-medium text-charcoal-900">{row.reorderLevel}</p>
          <p className="text-body-sm text-text-muted">Min threshold</p>
        </div>
      ),
      width: '120px',
    },
    {
      key: 'status',
      header: 'Status',
      accessor: (row: InventoryItem) => {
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
      key: 'unitCost',
      header: 'Unit Cost',
      accessor: (row: InventoryItem) => (
        <div className="text-right">
          <p className="font-medium text-charcoal-900">{formatCurrency(row.unitCost)}</p>
          <p className="text-body-sm text-text-muted">Total: {formatCurrency(row.currentStock * row.unitCost)}</p>
        </div>
      ),
      width: '140px',
    },
    {
      key: 'lastRestocked',
      header: 'Last Restocked',
      accessor: (row: InventoryItem) => (
        <span className="text-body-sm text-text-muted">{formatDate(row.lastRestocked)}</span>
      ),
      width: '140px',
    },
    {
      key: 'actions',
      header: 'Actions',
      accessor: (row: InventoryItem) => (
        <DropdownMenu
          items={[
            { label: 'Restock', value: 'restock', icon: <PlusCircle className="w-4 h-4" />, onClick: () => handleRestock(row) },
            { label: 'Adjust Stock', value: 'adjust', icon: <RotateCcw className="w-4 h-4" />, onClick: () => handleAdjust(row) },
            { label: 'View History', value: 'history', icon: <History className="w-4 h-4" />, onClick: () => setHistoryItem(row) },
            { label: 'Delete Item', value: 'delete', icon: <Trash2 className="w-4 h-4" />, onClick: () => setDeleteConfirm(row), dangerous: true },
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
    const totalItems = inventory.length;
    const inStock = inventory.filter(i => i.status === 'in_stock').length;
    const lowStock = inventory.filter(i => i.status === 'low_stock').length;
    const outOfStock = inventory.filter(i => i.status === 'out_of_stock').length;
    const totalValue = inventory.reduce((sum, i) => sum + (i.currentStock * i.unitCost), 0);
    const categoriesCount = new Set(inventory.map(i => i.categoryName)).size;
    return { totalItems, inStock, lowStock, outOfStock, totalValue, categoriesCount };
  }, [inventory]);

  return (
    <div className="min-h-screen bg-charcoal-50">
      {/* Page Header */}
      <div className="bg-white border-b border-border">
        <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-display-md font-display font-medium text-charcoal-900">
                Inventory Management
              </h1>
              <p className="text-body text-text-muted mt-1">
                Track stock levels, manage suppliers, and monitor reorder points
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
                Export
              </Button>
              <Button variant="outline" leftIcon={<RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />} onClick={() => refresh()} disabled={isLoading}>
                Refresh
              </Button>
              <Button size="icon" className="h-11 w-11" onClick={handleAddItem} aria-label="Add Item" title="Add Item">
                <Plus className="w-5 h-5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className={containerPage} style={{ paddingTop: '1.5rem', paddingBottom: '1.5rem' }}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard title="Total Items" value={stats.totalItems} icon={<Package className="w-5 h-5" />} color="primary" />
          <StatCard title="In Stock" value={stats.inStock} icon={<CheckCircle2 className="w-5 h-5" />} color="success" />
          <StatCard title="Low Stock" value={stats.lowStock} icon={<AlertTriangle className="w-5 h-5" />} color="warning" />
          <StatCard title="Out of Stock" value={stats.outOfStock} icon={<MinusCircle className="w-5 h-5" />} color="error" />
          <StatCard title="Categories" value={stats.categoriesCount} icon={<Package className="w-5 h-5" />} color="primary" />
          <StatCard title="Total Value" value={formatCurrency(stats.totalValue)} icon={<Package className="w-5 h-5" />} color="accent" />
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(150px,170px)_minmax(150px,170px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by product, ID, category..."
              value={filters.search || ''}
              onChange={(e) => setFilters({ search: e.target.value })}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search inventory"
            />
          </div>

          <Select
            value={filters.status || ''}
            onChange={(e) => setFilters({ status: e.target.value as InventoryStatus | '' })}
            options={STATUS_OPTIONS}
            aria-label="Filter by status"
          />

          <Select
            value={filters.category || ''}
            onChange={(e) => setFilters({ category: e.target.value })}
            options={categoryOptions}
            aria-label="Filter by category"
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
            keyExtractor={(row) => row.inventoryId}
            selection={{
              selectedKeys: new Set(selectedIds),
              onSelectionChange: (keys) => setSelectedIds(Array.from(keys)),
            }}
            emptyMessage="No inventory items found"
            emptyAction={<p className="text-text-muted">Try adjusting your search or filters</p>}
          />
        </Card>

        {/* Pagination */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mt-4">
          <p className="text-body-sm text-text-muted">
            Showing <span className="font-medium text-charcoal-900">{paginatedItems.length}</span> of{' '}
            <span className="font-medium text-charcoal-900">{totalCount}</span> items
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
            {selectedIds.length > 0 && (
              <DropdownMenu
                items={[
                  { label: 'Mark as Discontinued', value: 'discontinued', onClick: () => handleBulkStatus('discontinued') },
                  { label: 'Restore Stock Status', value: 'restore', onClick: () => handleBulkStatus('in_stock') },
                  { label: 'Delete Selected', value: 'delete', onClick: handleBulkDelete, dangerous: true },
                ]}
                trigger={<Button variant="outline" size="sm">Bulk Actions</Button>}
              />
            )}
          </div>
        </div>
      </div>

      {/* Edit Inventory Modal */}
      <Modal
        isOpen={!!editItem}
        onClose={() => { setEditItem(null); setIsCreatingItem(false); }}
        title={isCreatingItem ? 'Add Inventory Item' : editMode === 'restock' ? 'Restock Inventory' : 'Adjust Inventory'}
        size="lg"
      >
        {editItem && (
          <div className="space-y-4">
            <div>
              <label className="label">Product</label>
              <Input
                value={isCreatingItem ? editForm.productName ?? '' : editItem.productName}
                onChange={(e) => setEditForm(prev => ({ ...prev, productName: e.target.value }))}
                disabled={!isCreatingItem}
              />
            </div>
            {isCreatingItem && (
              <div>
                <label className="label">Category</label>
                <Input
                  value={editForm.categoryName ?? ''}
                  onChange={(e) => setEditForm(prev => ({ ...prev, categoryName: e.target.value }))}
                  placeholder="e.g., Ingredients"
                />
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Current Stock</label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={currentStockInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                    setCurrentStockInput(digits);
                  }}
                  aria-label="Current stock as a whole number"
                  placeholder="Enter a whole number"
                />
              </div>
              <div>
                <label className="label">Reserved Stock</label>
                <Input
                  type="number"
                  min="0"
                  value={editItem.reservedStock}
                  disabled
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Reorder Level</label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={reorderLevelInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                    setReorderLevelInput(digits);
                  }}
                  aria-label="Reorder level as a whole number"
                  placeholder="Enter a whole number"
                />
              </div>
              <div>
                <label className="label">Max Stock Level</label>
                <Input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={maxStockLevelInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                    setMaxStockLevelInput(digits);
                  }}
                  aria-label="Max stock level as a whole number"
                  placeholder="Enter a whole number"
                />
              </div>
            </div>
            <div>
              <label className="label">Unit Cost</label>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={unitCostInput}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                  setUnitCostInput(digits);
                }}
                aria-label="Unit cost as a whole number"
                placeholder="Enter a whole number"
              />
            </div>
            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => { setEditItem(null); setIsCreatingItem(false); }} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleSaveEdit} className="flex-1">
                {isCreatingItem ? 'Add Item' : 'Save Changes'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmModal
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDeleteItem}
        title="Delete Inventory Item"
        message={deleteConfirm ? `Archive ${deleteConfirm.productName} from inventory? Its stock history will be retained.` : ''}
        confirmText="Delete"
        variant="danger"
      />

      <Modal
        isOpen={!!historyItem}
        onClose={() => setHistoryItem(null)}
        title={`Stock History${historyItem ? ` · ${historyItem.productName}` : ''}`}
        size="lg"
      >
        {historyItem && (
          <div className="space-y-4">
            {inventoryHistory.filter(entry => entry.inventoryId === historyItem.inventoryId).length ? (
              <div className="max-h-80 overflow-y-auto divide-y divide-border">
                {inventoryHistory
                  .filter(entry => entry.inventoryId === historyItem.inventoryId)
                  .map(entry => (
                    <div key={entry.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-charcoal-900">{entry.action}</p>
                        <p className="text-body-sm text-text-muted">{formatDate(entry.createdAt)}</p>
                      </div>
                      <p className="text-body-sm">
                        {entry.previousStock} <span className="text-text-muted">→</span> <span className="font-medium">{entry.newStock}</span>
                      </p>
                    </div>
                  ))}
              </div>
            ) : <p className="text-body-sm text-text-muted">No stock changes have been recorded for this item.</p>}
            <Button variant="outline" onClick={() => setHistoryItem(null)} className="w-full">Close</Button>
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