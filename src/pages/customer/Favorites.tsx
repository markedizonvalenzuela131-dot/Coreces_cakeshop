// ============================================================================
// CorecesCake Bakery - Favorites Page
// ============================================================================

import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Search,
  X,
  Grid,
  List,
  ShoppingBag,
  Tag,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { Button, Badge, Card, Input, Select } from '@/components/ui';
import { formatCurrency, cn } from '@/lib/utils';
import { useAuth, useCart, useFavorites } from '@/context';
import { toast } from '@/context';
import { ProductCard } from '@/components/products';
import type { FavoriteItem } from '@/context/FavoritesContext';

// -----------------------------------------------------------------------------
// Favorites Page
// -----------------------------------------------------------------------------

export function Favorites() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const { state, removeFromFavorites, clearFavorites, isFavorite, toggleFavorite, getFavorites } = useFavorites();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'recent' | 'price-low' | 'price-high' | 'name'>('recent');

  const favorites = getFavorites();

  // Get unique categories from favorites
  const categories = useMemo(() => {
    const cats = new Set<string>();
    favorites.forEach(fav => fav.categoryName && cats.add(fav.categoryName));
    return ['all', ...Array.from(cats)];
  }, [favorites]);

  // Filter and sort favorites
  const filteredFavorites = useMemo(() => {
    let result = [...favorites];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(fav =>
        fav.productName.toLowerCase().includes(query) ||
        fav.categoryName.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (filterCategory !== 'all') {
      result = result.filter(fav => fav.categoryName === filterCategory);
    }

    // Sort
    result.sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return a.price - b.price;
        case 'price-high':
          return b.price - a.price;
        case 'name':
          return a.productName.localeCompare(b.productName);
        case 'recent':
        default:
          return 0; // Keep original order (most recent first from context)
      }
    });

    return result;
  }, [favorites, searchQuery, filterCategory, sortBy]);

  // Convert FavoriteItem to product-like object for ProductCard
  const createProductFromFavorite = (fav: FavoriteItem) => ({
    productId: fav.productId,
    productName: fav.productName,
    description: '',
    price: fav.price,
    imageReference: fav.imageReference,
    availabilityStatus: fav.availabilityStatus as 'Available' | 'Limited' | 'Out of Stock' | 'Discontinued',
    categoryName: fav.categoryName,
    categoryId: '',
    featured: false,
    slug: fav.productId,
    metaTitle: fav.productName,
    metaDescription: '',
    dateAdded: fav.addedAt,
    lastUpdated: fav.addedAt,
  });

  // Handle add to cart from favorite
  const handleAddToCart = (product: ReturnType<typeof createProductFromFavorite>) => {
    if (product.availabilityStatus !== 'Available') {
      toast.error('This cake is not currently available.');
      return;
    }
    addItem(product, 1);
  };

  // Handle view details
  const handleViewDetails = (product: ReturnType<typeof createProductFromFavorite>) => {
    navigate(`/product/${product.productId}`);
  };

  // Handle remove from favorites
  const handleRemoveFavorite = (productId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    removeFromFavorites(productId);
    toast.info('Removed from favorites');
  };

  // Handle clear all favorites
  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to remove all items from your favorites?')) {
      clearFavorites();
      toast.success('All favorites cleared');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-warm-50 flex items-center justify-center">
        <div className="container-page text-center py-16">
          <div className="max-w-md mx-auto">
            <Heart className="w-16 h-16 text-charcoal-200 mx-auto mb-6" />
            <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-4">
              Sign in to View Favorites
            </h1>
            <p className="text-body text-text-muted mb-8">
              Your favorite items are saved to your account. Please sign in or create an account to access your wishlist.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" onClick={() => navigate('/login?redirect=/favorites')}>
                Sign In
              </Button>
              <Button size="lg" variant="outline" onClick={() => navigate('/register?redirect=/favorites')}>
                Create Account
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (favorites.length === 0) {
    return (
      <div className="min-h-screen bg-warm-50">
        <div className="container-page py-16">
          <div className="max-w-md mx-auto text-center">
            <Heart className="w-16 h-16 text-charcoal-200 mx-auto mb-6" />
            <h1 className="text-display-sm font-display font-medium text-charcoal-900 mb-4">
              No Favorites Yet
            </h1>
            <p className="text-body text-text-muted mb-8">
              Start exploring our cakes and click the heart icon to save your favorites for later.
            </p>
            <Button size="lg" onClick={() => navigate('/catalog')}>
              Browse Catalog
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-warm-50">
      {/* Page Header */}
      <div className="bg-white border-b border-border sticky top-0 z-10">
        <div className="container-page py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-display-md font-display font-medium text-charcoal-900">
                My Favorites
              </h1>
              <p className="text-body text-text-muted mt-1">
                {favorites.length} item{favorites.length !== 1 ? 's' : ''} saved
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
              {favorites.length > 0 && (
                <Button variant="outline" onClick={handleClearAll} className="w-full sm:w-auto">
                  <X className="w-4 h-4 mr-2" />
                  Clear All
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white border-b border-border">
        <div className="container-page py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(260px,1fr)_minmax(170px,200px)_minmax(190px,220px)_auto] lg:items-center">
            {/* Search */}
            <div className="sm:col-span-2 lg:col-span-1">
              <Input
                type="search"
                placeholder="Search favorites..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="h-5 w-5" aria-hidden="true" />}
                aria-label="Search favorites"
              />
            </div>

            {/* Filters */}
            <Select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              options={categories.map(c => ({ value: c, label: c === 'all' ? 'All Categories' : c }))}
              className="w-full"
              aria-label="Filter favorites by category"
            />

            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              options={[
                { value: 'recent', label: 'Recently Added' },
                { value: 'price-low', label: 'Price: Low to High' },
                { value: 'price-high', label: 'Price: High to Low' },
                { value: 'name', label: 'Name A-Z' },
              ]}
              className="w-full"
              aria-label="Sort favorites"
            />

            {/* View Toggle */}
            <div className="flex w-fit items-center overflow-hidden rounded-lg border border-border sm:col-span-2 sm:justify-self-end lg:col-span-1 lg:justify-self-auto">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'grid'
                    ? 'bg-primary text-white'
                    : 'text-charcoal-400 hover:text-charcoal-600 hover:bg-charcoal-50'
                )}
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'list'
                    ? 'bg-primary text-white'
                    : 'text-charcoal-400 hover:text-charcoal-600 hover:bg-charcoal-50'
                )}
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Favorites Grid/List */}
      <div className="container-page py-8">
        {filteredFavorites.length === 0 ? (
          <div className="text-center py-16">
            <AlertCircle className="w-12 h-12 text-charcoal-200 mx-auto mb-4" />
            <h3 className="text-heading-md font-medium text-charcoal-900 mb-2">
              No favorites found
            </h3>
            <p className="text-body text-text-muted mb-6">
              {searchQuery || filterCategory !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Your favorites list is empty'}
            </p>
            {(searchQuery || filterCategory !== 'all') && (
              <Button variant="outline" onClick={() => { setSearchQuery(''); setFilterCategory('all'); }}>
                <X className="w-4 h-4 mr-2" />
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Results Info */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <p className="text-body-sm text-text-muted">
                Showing <span className="font-medium text-charcoal-900">{filteredFavorites.length}</span> of{' '}
                <span className="font-medium text-charcoal-900">{favorites.length}</span> favorites
              </p>
            </div>

            {/* Product Grid/List */}
            <div
              className={cn(
                'gap-6',
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                  : 'flex flex-col'
              )}
              role="list"
              aria-label="Favorite products"
            >
              {filteredFavorites.map((fav) => {
                const product = createProductFromFavorite(fav);
                return (
                  <ProductCard
                    key={fav.productId}
                    product={product}
                    variant={viewMode === 'list' ? 'list' : 'grid'}
                    onAddToCart={handleAddToCart}
                    onViewDetails={handleViewDetails}
                    onToggleFavorite={() => toggleFavorite(product)}
                    isFavorite={isFavorite(fav.productId)}
                  />
                );
              })}
            </div>
          </>
        )}

        {/* CTA Section */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-primary-light text-primary rounded-full text-body-sm font-medium mb-4">
            <CheckCircle2 className="w-4 h-4" />
            {filteredFavorites.length} item{filteredFavorites.length !== 1 ? 's' : ''} in your wishlist
          </div>
          <p className="text-body text-text-muted mb-6">
            Ready to order? Add items to your cart or continue browsing.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={() => navigate('/cart')}>
              <ShoppingBag className="w-5 h-5 mr-2" />
              Go to Cart
            </Button>
            <Button size="lg" variant="outline" onClick={() => navigate('/catalog')}>
              <Tag className="w-5 h-5 mr-2" />
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}