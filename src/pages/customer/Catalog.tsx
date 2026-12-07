// ============================================================================
// SweetCrumb Bakery - Catalog Page (Refactored)
// ============================================================================

import { useState, useMemo, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { X, Grid, List, Search } from 'lucide-react';
import { Alert, Button, Input, Select, Card } from '@/components/ui';
import { ProductCard } from '@/components/products';
import { Breadcrumb } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useProducts, type ProductFilters } from '@/hooks';
import { EmptyState } from '@/components/common';
import { useCart } from '@/context';
import { useFavorites } from '@/context';

const sortOptions: Array<{ value: NonNullable<ProductFilters['sortBy']>; label: string }> = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'name-asc', label: 'Name: A-Z' },
];

const availabilityOptions = ['Available', 'Limited', 'Out of Stock'] as const;

// -----------------------------------------------------------------------------
// Catalog Page
// -----------------------------------------------------------------------------

export function Catalog() {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();
  const [searchParams, setSearchParams] = useSearchParams();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const {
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
  } = useProducts();

  const handleAddToCart = (product: (typeof paginatedProducts)[number]) => {
    addItem(product, 1);
  };

  const handleViewDetails = (product: (typeof paginatedProducts)[number]) => {
    navigate(`/product/${product.productId}`);
  };

  // Parse search params to initialize filters
  const categoryId = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';
  const sortParam = searchParams.get('sort');
  const sort = sortOptions.find(option => option.value === sortParam)?.value ?? 'newest';
  const availabilityParam = searchParams.get('availability');
  const availability = availabilityOptions.find(value => value === availabilityParam) ?? '';
  const requestedPage = Number(searchParams.get('page')) || 1;

  // Sync URL params with filters
  useEffect(() => {
    setFilters({
      category: categoryId,
      search,
      sortBy: sort,
      availability,
    });
    setPage(requestedPage);
  }, [categoryId, search, sort, availability, requestedPage, setFilters, setPage]);

  const handleClearFilters = () => {
    const newParams = new URLSearchParams(searchParams);
    ['category', 'search', 'sort', 'availability', 'page'].forEach(param => newParams.delete(param));
    setSearchParams(newParams);
    clearFilters();
  };

  const handleSearchChange = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set('search', value);
    else newParams.delete('search');
    newParams.delete('page');
    setSearchParams(newParams);
  };

  const handleSortChange = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set('sort', value);
    setSearchParams(newParams);
  };

  const handleCategoryChange = (value: string) => {
    if (value === 'custom') {
      navigate('/custom-cake');
      return;
    }
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set('category', value);
    else newParams.delete('category');
    newParams.delete('page');
    setSearchParams(newParams);
  };

  const handleAvailabilityChange = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) newParams.set('availability', value);
    else newParams.delete('availability');
    newParams.delete('page');
    setSearchParams(newParams);
  };

  const handlePageChange = (page: number) => {
    const newParams = new URLSearchParams(searchParams);
    if (page > 1) newParams.set('page', String(page));
    else newParams.delete('page');
    setSearchParams(newParams);
    setPage(page);
  };

  const activeCategory = categories.find(c => c.categoryId === categoryId);

  return (
    <div className="min-h-screen bg-warm-50">
      {/* Breadcrumb */}
      <div className="bg-white border-b border-border">
        <div className="container-page py-4">
          <Breadcrumb
            items={[
              { label: 'Home', href: '/' },
              { label: 'Catalog', href: '/catalog' },
              { label: activeCategory?.categoryName || 'All Products', current: true },
            ]}
          />
        </div>
      </div>

      <div className="container-page py-8">
        <div>
          {/* Main Content */}
          <section className="flex-1 min-w-0" aria-labelledby="catalog-title">
            {/* Catalog Header */}
            <div className="mb-6">
              <h1 id="catalog-title" className="text-display-md font-display font-medium text-charcoal-900">
                {activeCategory?.categoryName || 'All Products'}
              </h1>
              <p className="text-body text-text-muted mt-1">
                {isLoading ? 'Loading products...' : `${totalCount} product${totalCount !== 1 ? 's' : ''} found`}
              </p>
            </div>

            {/* Inline Filters Toolbar */}
            <Card className="mb-6 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(240px,1fr)_minmax(160px,190px)_minmax(150px,170px)_minmax(165px,185px)_auto] lg:items-center">
                <div className="sm:col-span-2 lg:col-span-1">
                  <Input
                    type="search"
                    placeholder="Search cakes..."
                    value={filters.search}
                    onChange={e => handleSearchChange(e.target.value)}
                    leftIcon={<Search className="h-4 w-4" aria-hidden="true" />}
                    aria-label="Search cakes"
                  />
                </div>

                <Select
                  value={filters.category}
                  onValueChange={handleCategoryChange}
                  options={[
                    { value: '', label: 'All Categories' },
                    { value: 'custom', label: 'Custom Cakes' },
                    ...categories.map(c => ({ value: c.categoryId, label: c.categoryName })),
                  ]}
                  aria-label="Filter by category"
                />

                <Select
                  value={filters.availability}
                  onValueChange={handleAvailabilityChange}
                  options={[
                    { value: '', label: 'All Availability' },
                    { value: 'Available', label: 'In Stock' },
                    { value: 'Limited', label: 'Limited' },
                    { value: 'Out of Stock', label: 'Out of Stock' },
                  ]}
                  aria-label="Filter by availability"
                />

                <Select
                  value={filters.sortBy}
                  onValueChange={handleSortChange}
                  options={sortOptions}
                  aria-label="Sort products"
                />

                <div className="flex items-center justify-between gap-3 sm:col-span-2 sm:justify-end lg:col-span-1">
                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" className="text-error" onClick={handleClearFilters}>
                      <X className="mr-1 h-4 w-4" />
                      Clear filters
                    </Button>
                  )}
                  <div className="flex items-center overflow-hidden rounded-lg border border-border">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      className={cn('p-2 transition-colors', viewMode === 'grid' ? 'bg-primary text-white' : 'text-text-muted hover:bg-warm-50')}
                      aria-label="Grid view"
                      aria-pressed={viewMode === 'grid'}
                    >
                      <Grid className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('list')}
                      className={cn('p-2 transition-colors', viewMode === 'list' ? 'bg-primary text-white' : 'text-text-muted hover:bg-warm-50')}
                      aria-label="List view"
                      aria-pressed={viewMode === 'list'}
                    >
                      <List className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>

            {/* Product Grid/List */}
            {error ? (
              <Alert
                variant="error"
                title="Unable to load products"
                description={error}
                action={
                  <Button variant="outline" size="sm" onClick={() => void refresh()}>
                    Try again
                  </Button>
                }
              />
            ) : isLoading ? (
              <div className="py-12 text-center text-text-muted" role="status">
                Loading cakes...
              </div>
            ) : paginatedProducts.length > 0 ? (
              <>
                {viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {paginatedProducts.map(product => (
                      <ProductCard
                        key={product.productId}
                        product={product}
                        variant="grid"
                        onAddToCart={handleAddToCart}
                        onViewDetails={handleViewDetails}
                        onToggleFavorite={toggleFavorite}
                        isFavorite={isFavorite(product.productId)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4" role="list">
                    {paginatedProducts.map(product => (
                      <ProductCard
                        key={product.productId}
                        product={product}
                        variant="list"
                        onAddToCart={handleAddToCart}
                        onViewDetails={handleViewDetails}
                        onToggleFavorite={toggleFavorite}
                        isFavorite={isFavorite(product.productId)}
                      />
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="mt-10 flex items-center justify-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1}>
                      Previous
                    </Button>
                    {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
                      let pageNum = index + 1;
                      if (totalPages > 5) {
                        if (currentPage <= 3) pageNum = index + 1;
                        else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + index;
                        else pageNum = currentPage - 2 + index;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    <Button variant="outline" size="sm" onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages}>
                      Next
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                illustration="products"
                title="No products found"
                description="Try adjusting your filters or search terms"
                action={hasActiveFilters ? {
                  label: 'Clear Filters',
                  onClick: handleClearFilters,
                  variant: 'outline',
                } : undefined}
              />
            )}

          </section>
        </div>
      </div>
    </div>
  );
}