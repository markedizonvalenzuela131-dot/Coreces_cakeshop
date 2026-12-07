// ============================================================================
// SweetCrumb Bakery - ProductCard Component
// ============================================================================

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Eye } from 'lucide-react';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { formatCurrency, cn, getProductImageFitClass } from '@/lib/utils';
import type { ProductRecord } from '@/data/mockData.types';

interface ProductCardProps {
  product: ProductRecord;
  variant?: 'grid' | 'list' | 'featured';
  onAddToCart?: (product: ProductRecord) => void;
  onViewDetails?: (product: ProductRecord) => void;
  onToggleFavorite?: (product: ProductRecord) => void;
  isFavorite?: boolean;
  showActions?: boolean;
  className?: string;
}

export function ProductCard({
  product,
  variant = 'grid',
  onAddToCart,
  onViewDetails,
  onToggleFavorite,
  isFavorite = false,
  showActions = true,
  className,
}: ProductCardProps) {
  const navigate = useNavigate();

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart?.(product);
  };

  const handleViewDetails = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onViewDetails) {
      onViewDetails(product);
      return;
    }
    navigate(`/product/${encodeURIComponent(product.productId)}`);
  };

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite?.(product);
  };

  if (variant === 'list') {
    return (
      <div className={cn('product-card flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 text-text-primary shadow-card transition-shadow hover:shadow-elevated', className)}>
        <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-xl bg-surface-hover">
          <img
            src={product.imageReference}
            alt={product.productName}
            className={cn('w-full h-full', getProductImageFitClass(product.categoryId))}
            loading="lazy"
            onError={event => {
              event.currentTarget.onerror = null;
              event.currentTarget.src = '/placeholder-cake.svg';
            }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-medium text-sm text-charcoal-900 truncate">{product.productName}</h3>
              <p className="text-xs text-text-muted truncate mt-1">{product.description}</p>
            </div>
            {product.featured && (
              <Badge variant="secondary" size="sm">Featured</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 mt-2">
            <Badge
              variant={product.availabilityStatus === 'Available' ? 'success' :
                     product.availabilityStatus === 'Limited' ? 'warning' : 'error'}
              size="sm"
            >
              {product.availabilityStatus}
            </Badge>
            <span className="text-caption text-text-muted">{product.categoryName}</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-heading-sm font-semibold text-primary whitespace-nowrap">
            {formatCurrency(product.price)}
          </p>
          {showActions && (
            <div className="flex items-center gap-2">
              {onToggleFavorite && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleToggleFavorite}
                  aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                >
                  <Heart
                    className={cn('w-5 h-5', isFavorite ? 'fill-primary text-primary' : 'text-charcoal-400')}
                    fill={isFavorite ? 'currentColor' : 'none'}
                  />
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleViewDetails}
              >
                View
              </Button>
              {product.availabilityStatus === 'Available' && onAddToCart && (
                <Button
                  size="sm"
                  onClick={handleAddToCart}
                >
                  <ShoppingCart className="w-4 h-4 mr-1" />
                  Add
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <article className={cn('product-card group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface text-text-primary shadow-card transition-all hover:-translate-y-1 hover:shadow-elevated', className)}>
      <div className="relative aspect-[4/3] overflow-hidden bg-surface-hover sm:aspect-square">
        <img
          src={product.imageReference}
          alt={product.productName}
          className={cn('w-full h-full transition-transform duration-500 ease-out group-hover:scale-105', getProductImageFitClass(product.categoryId))}
          loading="lazy"
          onError={event => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = '/placeholder-cake.svg';
          }}
        />
        <div className="absolute left-3 right-3 top-3 flex items-start justify-between gap-2">
          {product.featured && (
            <Badge variant="secondary" className="shadow-md">Bestseller</Badge>
          )}
          {onToggleFavorite && <button
            type="button"
            onClick={handleToggleFavorite}
            className={cn(
              'ml-auto flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
              isFavorite
                ? 'bg-primary text-white'
                : 'bg-white/90 text-charcoal-600 hover:bg-white hover:text-primary'
            )}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Heart
              className={cn('w-5 h-5', isFavorite ? 'fill-current' : '')}
              fill={isFavorite ? 'currentColor' : 'none'}
            />
          </button>}
        </div>
        <div className="absolute bottom-3 left-3">
          <Badge
            variant={product.availabilityStatus === 'Available' ? 'success' :
                   product.availabilityStatus === 'Limited' ? 'warning' : 'error'}
          >
            {product.availabilityStatus}
          </Badge>
        </div>
      </div>

      <div className="flex flex-1 flex-col space-y-3 p-4">
        <div>
          <h3 className="min-h-[2.5rem] line-clamp-2 font-medium leading-5 text-sm text-charcoal-900">{product.productName}</h3>
          <p className="text-xs text-text-muted line-clamp-2 mt-1">{product.description}</p>
        </div>

        <div className="flex min-w-0 flex-col gap-1 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-heading-sm font-semibold text-primary">{formatCurrency(product.price)}</p>
          <span className="max-w-full truncate text-caption text-text-muted sm:max-w-[48%]" title={product.categoryName}>
            {product.categoryName}
          </span>
        </div>

        {showActions && (
          <div className="mt-auto flex min-w-0 gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              className="min-w-0 flex-1 whitespace-nowrap px-2 text-xs"
              onClick={handleViewDetails}
              leftIcon={<Eye className="h-4 w-4 shrink-0" />}
            >
              Details
            </Button>
            {product.availabilityStatus === 'Available' && onAddToCart && (
              <Button
                size="sm"
                className="min-w-0 flex-1 whitespace-nowrap px-2 text-xs"
                onClick={handleAddToCart}
                leftIcon={<ShoppingCart className="h-4 w-4 shrink-0" />}
              >
                Add to cart
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}