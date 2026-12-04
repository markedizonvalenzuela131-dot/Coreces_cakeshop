// ============================================================================
// SweetCrumb Bakery - Admin Products Page (Refactored)
// ============================================================================

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, Grid, X, Download, Upload, ChevronDown } from 'lucide-react';
import { Alert, Button, Input, Select, Badge, DropdownMenu, Modal, ConfirmModal } from '@/components/ui';
import { Card, Table } from '@/components/ui';
import { createProductColumns, ProductCard } from '@/components/products';
import { Breadcrumb } from '@/components/ui';
import { formatCurrency, cn } from '@/lib/utils';
import { containerPage } from '@/styles';
import { useAdminProducts } from '@/hooks';
import { EmptyState } from '@/components/common';
import { toast } from '@/context';
import type { ProductFilters } from '@/hooks/useProducts';
import type { AvailabilityStatus } from '@/types';
import type { ProductRecord } from '@/data/mockData.types';
import { downloadCsv } from '@/utils/downloadCsv';

const statusOptions: Array<{ value: AvailabilityStatus | ''; label: string }> = [
  { value: '', label: 'All Statuses' },
  { value: 'Available', label: 'Available' },
  { value: 'Limited', label: 'Limited' },
  { value: 'Out of Stock', label: 'Out of Stock' },
  { value: 'Discontinued', label: 'Discontinued' },
];

const sortOptions: Array<{ value: NonNullable<ProductFilters['sortBy']>; label: string }> = [
  { value: 'newest', label: 'Newest First' },
  { value: 'name-asc', label: 'Name: A-Z' },
  { value: 'name-desc', label: 'Name: Z-A' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'popular', label: 'Most Popular' },
];

interface ImportedProduct {
  productId?: string;
  productName: string;
  categoryId: string;
  categoryName: string;
  description: string;
  price: number;
  availabilityStatus: AvailabilityStatus;
  imageReference: string;
  featured: boolean;
  slug: string;
  metaTitle: string;
  metaDescription: string;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
      field = '';
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error('The CSV file contains an unclosed quoted field.');
  row.push(field);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

export function Products() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [selectedProduct, setSelectedProduct] = useState<ProductRecord | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<ProductRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<Record<string, string>[]>([]);
  const [importRows, setImportRows] = useState<ImportedProduct[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const {
    products,
    filteredProducts,
    paginatedProducts,
    categories,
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
    createProduct,
    updateProduct,
    deleteProduct,
    toggleFeatured,
  } = useAdminProducts();

  // Selection handlers
  const toggleSelectAll = () => {
    if (selectedIds.length === paginatedProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedProducts.map(p => p.productId));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    if (!window.confirm(`Delete ${selectedIds.length} product(s)?`)) return;
    try {
      for (const id of selectedIds) {
        await deleteProduct(id);
      }
      setSelectedIds([]);
      toast.success('Products deleted', `${selectedIds.length} product(s) have been deleted.`);
    } catch (error) {
      toast.error('Failed to delete', 'Some products could not be deleted.');
    }
  };

  const handleBulkStatusChange = async (status: AvailabilityStatus) => {
    if (!selectedIds.length) return;
    try {
      for (const id of selectedIds) {
        await updateProduct(id, { availabilityStatus: status });
      }
      setSelectedIds([]);
      toast.success('Status updated', `${selectedIds.length} product(s) updated to ${status}.`);
    } catch (error) {
      toast.error('Failed to update', 'Some products could not be updated.');
    }
  };

  const handleExport = () => {
    const headers = ['Product ID', 'Name', 'Category', 'Price', 'Status', 'Featured', 'Description'];
    const rows = filteredProducts.map(product => [
      product.productId,
      product.productName,
      product.categoryName,
      product.price,
      product.availabilityStatus,
      product.featured ? 'Yes' : 'No',
      product.description,
    ]);
    downloadCsv(`products-export-${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    toast.success('Export complete', `${filteredProducts.length} matching product(s) exported to CSV.`);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setImportFile(file || null);
    setImportRows([]);
    setImportPreview([]);
    setImportError(null);
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => setImportError('Could not read the selected CSV file.');
    reader.onload = event => {
      try {
        const content = event.target?.result;
        if (typeof content !== 'string') throw new Error('The selected file could not be read as text.');
        const parsedRows = parseCsv(content.replace(/^\uFEFF/, ''));
        if (parsedRows.length < 2) throw new Error('The CSV must include a header row and at least one product.');
        const headers = parsedRows[0].map(header => header.trim().toLowerCase());
        const getValue = (values: string[], ...names: string[]) => {
          const index = headers.findIndex(header => names.includes(header));
          return index >= 0 ? (values[index] || '').trim() : '';
        };
        if (!headers.some(header => ['name', 'product name'].includes(header)) ||
            !headers.some(header => ['category', 'category name', 'category id'].includes(header)) ||
            !headers.includes('price') ||
            !headers.includes('description')) {
          throw new Error('Required columns: Name, Category, Price, and Description.');
        }

        const imported: ImportedProduct[] = [];
        const preview: Record<string, string>[] = [];
        const seenIds = new Set<string>();
        parsedRows.slice(1).forEach((values, rowIndex) => {
          const productId = getValue(values, 'product id');
          const productName = getValue(values, 'name', 'product name');
          const categoryValue = getValue(values, 'category', 'category name', 'category id');
          const category = categories.find(item =>
            item.categoryId.toLowerCase() === categoryValue.toLowerCase() ||
            item.categoryName.toLowerCase() === categoryValue.toLowerCase()
          );
          const description = getValue(values, 'description');
          const price = Number(getValue(values, 'price'));
          const statusValue = getValue(values, 'status', 'availability', 'availability status') || 'Available';
          const availabilityStatus = statusOptions.find(option =>
            option.value && option.value.toLowerCase() === statusValue.toLowerCase()
          )?.value;
          const featuredValue = getValue(values, 'featured').toLowerCase();
          const isFeatured = ['yes', 'true', '1'].includes(featuredValue);

          if (!productName) throw new Error(`Row ${rowIndex + 2}: product name is required.`);
          if (!category) throw new Error(`Row ${rowIndex + 2}: category "${categoryValue}" was not found.`);
          if (!Number.isFinite(price) || price < 1000 || price > 5000) throw new Error(`Row ${rowIndex + 2}: price must be between ₱1,000 and ₱5,000.`);
          if (description.length < 10) throw new Error(`Row ${rowIndex + 2}: description must be at least 10 characters.`);
          if (!availabilityStatus) throw new Error(`Row ${rowIndex + 2}: "${statusValue}" is not a valid availability status.`);
          if (productId && seenIds.has(productId)) throw new Error(`Row ${rowIndex + 2}: product ID "${productId}" appears more than once.`);
          if (productId) seenIds.add(productId);

          imported.push({
            productId: productId || undefined,
            productName,
            categoryId: category.categoryId,
            categoryName: category.categoryName,
            description,
            price,
            availabilityStatus,
            imageReference: '/placeholder-cake.svg',
            featured: isFeatured,
            slug: productName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
            metaTitle: productName,
            metaDescription: description,
          });
          if (preview.length < 5) {
            preview.push({
              'Product ID': productId,
              Name: productName,
              Category: category.categoryName,
              Price: String(price),
              Status: availabilityStatus,
              Featured: isFeatured ? 'Yes' : 'No',
              Description: description,
            });
          }
        });
        setImportRows(imported);
        setImportPreview(preview);
      } catch (parseError) {
        setImportError(parseError instanceof Error ? parseError.message : 'Failed to parse CSV.');
      }
    };
    reader.readAsText(file);
  };

  const handleImportConfirm = async () => {
    if (!importFile || !importRows.length || importError) return;
    setIsImporting(true);
    try {
      for (const product of importRows) {
        const existing = product.productId
          ? products.find(item => item.productId === product.productId)
          : undefined;
        if (existing && product.productId) {
          await updateProduct(product.productId, product);
        } else {
          await createProduct(product);
        }
      }
      toast.success('Import complete', `${importRows.length} product(s) were added or updated.`);
      setShowImportModal(false);
      setImportFile(null);
      setImportRows([]);
      setImportPreview([]);
      setImportError(null);
    } catch (importFailure) {
      setImportError(importFailure instanceof Error ? importFailure.message : 'Failed to import products.');
    } finally {
      setIsImporting(false);
    }
  };

  const columns = createProductColumns({
    onView: (product) => { setSelectedProduct(product); },
    onEdit: (product) => { navigate(`/admin/products/${product.productId}/edit`); },
    onDelete: (product) => { setDeleteConfirm(product); },
    onToggleAvailability: (product) => {
      void updateProduct(product.productId, { availabilityStatus: product.availabilityStatus === 'Available' ? 'Out of Stock' : 'Available' })
        .catch(() => toast.error('Update failed', 'Product availability could not be changed.'));
    },
    onToggleFeatured: (product) => {
      void toggleFeatured(product.productId)
        .then(() => toast.success('Featured status updated', `${product.productName} was updated.`))
        .catch(() => toast.error('Update failed', 'Featured status could not be changed.'));
    },
  });

  const handleSortChange = (key: string, direction: 'asc' | 'desc') => {
    const sortMap: Record<string, ProductFilters['sortBy']> = {
      'dateAdded_desc': 'newest',
      'dateAdded_asc': 'oldest',
      'productName_asc': 'name-asc',
      'productName_desc': 'name-desc',
      'price_asc': 'price-asc',
      'price_desc': 'price-desc',
    };
    setFilters({ sortBy: sortMap[`${key}_${direction}`] });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    try {
      await deleteProduct(deleteConfirm.productId);
      setDeleteConfirm(null);
      toast.success('Product deleted', `${deleteConfirm.productName} was removed.`);
    } catch {
      toast.error('Delete failed', 'The product could not be deleted.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Products</h1>
          <p className="text-body text-text-muted mt-1">Manage your cake catalog</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleExport}>
            Export CSV
          </Button>
          <Button variant="outline" leftIcon={<Upload className="w-4 h-4" />} onClick={() => setShowImportModal(true)}>
            Import CSV
          </Button>
          <Link to="/admin/products/new" aria-label="Add Product" title="Add Product">
            <Button size="icon" className="h-11 w-11" aria-label="Add Product" title="Add Product">
              <Plus className="w-5 h-5" aria-hidden="true" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <Card className="p-4 border-primary">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-body-sm text-text-secondary">
              {selectedIds.length} product{selectedIds.length !== 1 ? 's' : ''} selected
            </span>
            <div className="flex flex-wrap gap-2">
              <DropdownMenu
                items={[
                  { value: 'available', label: 'Change Status → Available', onClick: () => handleBulkStatusChange('Available') },
                  { value: 'limited', label: 'Change Status → Limited', onClick: () => handleBulkStatusChange('Limited') },
                  { value: 'out-of-stock', label: 'Change Status → Out of Stock', onClick: () => handleBulkStatusChange('Out of Stock') },
                  { value: 'delete', label: 'Delete Selected', dangerous: true, onClick: handleBulkDelete },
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

      {/* Filters Toolbar */}
      <Card className="mb-6 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(150px,170px)_minmax(165px,185px)_auto] lg:items-center">
          <div className="sm:col-span-2 lg:col-span-1">
            <Input
              type="search"
              placeholder="Search by name, description..."
              value={filters.search}
              onChange={e => setFilters({ search: e.target.value })}
              leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
              aria-label="Search products"
            />
          </div>

          <Select
            value={filters.category}
            onValueChange={(value) => setFilters({ category: value })}
            options={[
              { value: '', label: 'All Categories' },
              ...categories.map(c => ({ value: c.categoryId, label: c.categoryName })),
            ]}
            aria-label="Filter by category"
          />

          <Select
            value={filters.availability}
            onValueChange={(value) => {
              const selected = statusOptions.find((option) => option.value === value);
              if (selected) setFilters({ availability: selected.value });
            }}
            options={statusOptions}
            aria-label="Filter by availability"
          />

          <Select
            value={filters.sortBy}
            onValueChange={(value) => {
              const selected = sortOptions.find((option) => option.value === value);
              if (selected) setFilters({ sortBy: selected.value });
            }}
            options={sortOptions}
            aria-label="Sort products"
          />

          <div className="flex items-center justify-between gap-3 sm:col-span-2 sm:justify-end lg:col-span-1">
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" className="text-error" onClick={clearFilters}>
                <X className="mr-1 h-4 w-4" />
                Clear filters
              </Button>
            )}
            <div className="flex items-center overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={cn('p-2 transition-colors', viewMode === 'table' ? 'bg-primary text-white' : 'text-text-muted hover:bg-warm-50')}
                aria-label="Table view"
                aria-pressed={viewMode === 'table'}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn('p-2 transition-colors', viewMode === 'grid' ? 'bg-primary text-white' : 'text-text-muted hover:bg-warm-50')}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <Grid className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Products Table/Grid */}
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
        {viewMode === 'table' ? (
          <>
            <Table
              columns={columns}
              data={paginatedProducts}
              keyExtractor={product => product.productId}
              sortable
              onSort={handleSortChange}
              defaultSortKey="dateAdded"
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
              emptyMessage={isLoading ? 'Loading products...' : 'No products found'}
            />
          </>
        ) : (
          <div className="p-6">
            {paginatedProducts.length === 0 ? (
              <EmptyState
                illustration="products"
                title="No products found"
                description="Try adjusting your filters or search terms"
                action={hasActiveFilters ? {
                  label: 'Clear Filters',
                  onClick: clearFilters,
                  variant: 'outline',
                } : undefined}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {paginatedProducts.map(product => (
                  <ProductCard
                    key={product.productId}
                    product={product}
                    variant="grid"
                    onViewDetails={() => setSelectedProduct(product)}
                    showActions={true}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Product Detail Modal */}
        <Modal
          isOpen={!!selectedProduct}
          onClose={() => setSelectedProduct(null)}
          title={selectedProduct?.productName}
          size="lg"
        >
          {selectedProduct && <ProductDetailModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />}
        </Modal>

        {/* Delete Confirmation Modal */}
        <ConfirmModal
          isOpen={!!deleteConfirm}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={handleDeleteConfirm}
          title="Delete Product"
          message={`Are you sure you want to delete "${deleteConfirm?.productName}"? This action cannot be undone.`}
          confirmText="Delete"
          cancelText="Cancel"
          variant="danger"
        />

        {/* Import CSV Modal */}
        <Modal
          isOpen={showImportModal}
          onClose={() => { setShowImportModal(false); setImportFile(null); setImportRows([]); setImportPreview([]); setImportError(null); }}
          title="Import Products from CSV"
          size="lg"
        >
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="label">CSV File</label>
              <input
                type="file"
                accept=".csv"
                onChange={handleImportFileChange}
                className="block w-full text-body-sm text-text-secondary
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-lg file:border-0
                  file:text-body-sm file:font-medium
                  file:bg-primary-light file:text-primary
                  hover:file:bg-primary/90"
              />
              <p className="text-body-sm text-text-muted">Upload a CSV file with columns: Product ID, Name, Category, Price, Status, Featured, Description</p>
            </div>

            {importPreview.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-medium text-charcoal-900">Preview (first 5 rows)</h4>
                <div className="overflow-x-auto max-h-64">
                  <table className="w-full text-body-sm">
                    <thead>
                      <tr className="border-b border-border">
                        {Object.keys(importPreview[0]).map(key => (
                          <th key={key} className="px-3 py-2 text-left font-medium text-text-secondary">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {importPreview.map((row, i) => (
                        <tr key={i}>
                          {Object.values(row).map((val, j) => (
                            <td key={j} className="px-3 py-2 text-charcoal-900">{val}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {importError && <p className="text-body-sm text-red-600" role="alert">{importError}</p>}

            <div className="flex gap-3 pt-4 border-t border-border">
              <Button variant="outline" onClick={() => { setShowImportModal(false); setImportFile(null); setImportRows([]); setImportPreview([]); setImportError(null); }} className="flex-1">
                Cancel
              </Button>
              <Button onClick={handleImportConfirm} disabled={!importFile || !importRows.length || Boolean(importError) || isImporting} loading={isImporting} className="flex-1">
                Import {importRows.length ? `${importRows.length} Products` : 'Products'}
              </Button>
            </div>
          </div>
        </Modal>
      </Card>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Product Detail Modal
// -----------------------------------------------------------------------------

function ProductDetailModal({ product, onClose }: { product: ProductRecord; onClose: () => void }) {
  return (
    <div className="space-y-6">
      <div className="flex items-start gap-6">
        <div className="w-32 h-32 rounded-xl overflow-hidden bg-warm-50 flex-shrink-0">
          <img src={product.imageReference || '/placeholder-cake.svg'} alt={product.productName} className="w-full h-full object-cover" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="primary">{product.categoryName}</Badge>
            <Badge
              variant={
                product.availabilityStatus === 'Available' ? 'success' :
                product.availabilityStatus === 'Limited' ? 'warning' : 'error'
              }
              size="md"
            >
              {product.availabilityStatus}
            </Badge>
          </div>
          <h3 className="text-heading-lg font-medium text-charcoal-900">{product.productName}</h3>
          <p className="text-body text-text-muted mt-1">{product.description}</p>
          <p className="text-heading-md font-semibold text-primary mt-4">{formatCurrency(product.price)}</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-border">
        <div className="space-y-2">
          <p className="text-caption text-text-muted">Date Added</p>
          <p className="font-medium text-charcoal-900">{new Date(product.dateAdded).toLocaleDateString()}</p>
        </div>
        <div className="space-y-2">
          <p className="text-caption text-text-muted">Last Updated</p>
          <p className="font-medium text-charcoal-900">{new Date(product.lastUpdated).toLocaleDateString()}</p>
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-border">
        <Button variant="outline" onClick={onClose}>Close</Button>
        <Link to={`/admin/products/${product.productId}/edit`}>
          <Button>Edit Product</Button>
        </Link>
      </div>
    </div>
  );
}