// ============================================================================
// SweetCrumb Bakery - Cart Page (Refactored)
// ============================================================================

import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Minus, ArrowLeft, Gift } from 'lucide-react';
import { Button, LinkButton, Input, Select, Badge, Alert, Card } from '@/components/ui';
import { formatCurrency, cn, roundTo, getProductImageFitClass } from '@/lib/utils';
import { useCart } from '@/context';
import { EmptyState } from '@/components/common';
import { api } from '@/services/api';
import type { CartItemWithProduct } from '@/types';

// -----------------------------------------------------------------------------
// Cart Page
// -----------------------------------------------------------------------------

export function Cart() {
  const navigate = useNavigate();
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart, isLoading } = useCart();
  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoDetails, setPromoDetails] = useState<{ name: string; type: string } | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  const discount = promoApplied ? promoDiscount : 0;
  const total = subtotal - discount;

  const isEmpty = items.length === 0;
  const hasUnavailableItems = items.some(item => item.product?.availabilityStatus !== 'Available');

  const handlePromoApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) {
      setPromoError('Please enter a promo code');
      return;
    }

    setValidatingPromo(true);
    setPromoError('');

    try {
      // Get product IDs and category IDs for validation
      const productIds = items.map(item => item.productId);
      const categoryIds = [...new Set(items.map(item => item.product?.categoryId).filter(Boolean))];

      const response = await api.post<{
        valid: boolean;
        promotion?: { name: string; type: string };
        discountAmount: number;
        error?: string;
      }>('/promotions/validate', {
        code: promoCode.trim().toUpperCase(),
        orderAmount: subtotal,
        productIds,
        categoryIds,
      });

      if (response.data?.valid) {
        setPromoApplied(true);
        setPromoDiscount(response.data.discountAmount);
        setPromoDetails(response.data.promotion || null);
        setPromoError('');
      } else {
        setPromoApplied(false);
        setPromoDiscount(0);
        setPromoDetails(null);
        setPromoError(response.data?.error || 'Invalid or expired promo code');
      }
    } catch (error) {
      setPromoApplied(false);
      setPromoDiscount(0);
      setPromoDetails(null);
      setPromoError(error instanceof Error ? error.message : 'Failed to validate promo code');
    } finally {
      setValidatingPromo(false);
    }
  };

  const handlePromoRemove = () => {
    setPromoApplied(false);
    setPromoDiscount(0);
    setPromoDetails(null);
    setPromoCode('');
    setPromoError('');
  };

  return (
    <div className="min-h-screen bg-warm-50">
      {/* Header */}
      <div className="bg-white border-b border-border sticky top-0 z-10">
        <div className="container-page py-4">
          <h1 className="text-display-md font-display font-medium text-charcoal-900">Shopping Cart</h1>
          <p className="text-body text-text-muted mt-1">{itemCount} item{itemCount !== 1 ? 's' : ''} in your cart</p>
        </div>
      </div>

      <div className="container-page py-8">
        {isEmpty ? (
          // Empty Cart
          <div className="max-w-2xl mx-auto text-center py-20">
            <Card className="bg-white border-border p-12">
              <EmptyState
                illustration="custom"
                icon={<svg className="w-10 h-10 text-warm-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2v-4a2 2 0 00-2-2zm-12 4a2 2 0 012-2h12a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4z" /></svg>}
                title="Your cart is empty"
                description="Looks like you haven't added any cakes yet."
                action={{
                  label: 'Continue Shopping',
                  onClick: () => navigate('/catalog'),
                  variant: 'primary',
                }}
              />
            </Card>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2">
                <Card padding="none" className="overflow-hidden">
                  <div className="p-4 sm:p-6 border-b border-border flex items-center justify-between">
                    <h2 className="text-heading-lg font-medium text-charcoal-900">
                      Cart Items ({itemCount})
                    </h2>
                    {items.length > 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearCart}
                        leftIcon={<Trash2 className="w-4 h-4 shrink-0" />}
                        className="items-center gap-1.5 leading-none text-error"
                      >
                        Clear Cart
                      </Button>
                    )}
                  </div>

                  <div className="divide-y divide-border">
                    {isLoading ? (
                      [...Array(3)].map((_, i) => (
                        <div key={i} className="p-6 animate-pulse flex gap-4">
                          <div className="w-24 h-24 rounded-lg bg-charcoal-100 flex-shrink-0" />
                          <div className="flex-1 space-y-3">
                            <div className="h-5 bg-charcoal-100 rounded w-3/4" />
                            <div className="h-4 bg-charcoal-100 rounded w-1/2" />
                            <div className="h-6 bg-charcoal-100 rounded w-1/4" />
                          </div>
                        </div>
                      ))
                    ) : items.map(item => (
                      <CartItem
                        key={item.cartItemId}
                        item={item}
                        onUpdateQuantity={updateQuantity}
                        onRemove={removeItem}
                      />
                    ))}
                  </div>
                </Card>

                {/* Promo Code */}
                <Card className="mt-6 p-6">
                  <h3 className="text-heading-md font-medium text-charcoal-900 mb-4">Promo Code</h3>
                  {promoApplied ? (
                    <Alert variant="success" className="text-body-sm" dismissible onDismiss={handlePromoRemove}>
                      <div className="flex items-center">
                        <span>
                          Promo code applied: <strong>{promoCode.toUpperCase()}</strong>
                          {promoDetails && <span className="ml-2 text-text-muted">({promoDetails.name})</span>}
                          {promoDetails?.type === 'free_pickup' ? ' - Free Pickup!' : ` - ${formatCurrency(discount)} off!`}
                        </span>
                      </div>
                    </Alert>
                  ) : (
                    <form onSubmit={handlePromoApply} className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                      <div className="min-w-0 flex-1">
                        <Input
                          type="text"
                          placeholder="Enter promo code"
                          value={promoCode}
                          onChange={e => { setPromoCode(e.target.value.toUpperCase()); setPromoError(''); }}
                          className="w-full min-w-0"
                          aria-label="Promo code"
                          disabled={validatingPromo}
                        />
                      </div>
                      <Button type="submit" disabled={validatingPromo} className="w-full shrink-0 sm:w-auto">
                        {validatingPromo ? 'Validating...' : 'Apply'}
                      </Button>
                      {promoError && <Alert variant="error" className="w-full text-body-sm sm:basis-full">{promoError}</Alert>}
                    </form>
                  )}
                </Card>

                {/* Continue Shopping */}
                <div className="mt-6 text-center">
                  <LinkButton to="/catalog" variant="ghost" leftIcon={<ArrowLeft className="w-5 h-5" />}>
                    Continue Shopping
                  </LinkButton>
                </div>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1">
                <Card className="sticky top-24 p-6 space-y-6">
                  <h2 className="text-heading-lg font-medium text-charcoal-900">Order Summary</h2>

                  <div className="space-y-3 text-body">
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Subtotal ({itemCount} items)</span>
                      <span className="font-medium text-charcoal-900">{formatCurrency(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-sage-600">
                        <span>Discount ({promoDetails?.name || promoCode.toUpperCase()})</span>
                        <span className="font-medium">-{formatCurrency(discount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-text-secondary">Pickup Fee</span>
                      <span className="font-medium text-charcoal-900">{promoDetails?.type === 'free_pickup' ? 'Free' : 'Free'}</span>
                    </div>

                    <div className="pt-3 border-t border-border flex justify-between text-heading-sm font-semibold">
                      <span>Total</span>
                      <span className="text-primary">{formatCurrency(total)}</span>
                    </div>
                  </div>

                  <Alert
                    variant="info"
                    className="text-body-sm"
                    icon={<Gift className="w-5 h-5 text-sage-600" />}
                  >
                    Pickup is free! Select your preferred date & time at checkout.
                  </Alert>

                  {hasUnavailableItems && (
                    <Alert variant="error" className="text-body-sm">
                      Remove unavailable cakes before continuing to checkout.
                    </Alert>
                  )}
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => navigate(promoApplied ? `/checkout?promo=${encodeURIComponent(promoCode.toUpperCase())}` : '/checkout')}
                    disabled={hasUnavailableItems}
                  >
                    Proceed to Checkout
                  </Button>

                  <p className="text-center text-caption text-text-muted">
                    Secure checkout • Easy returns • Quality guaranteed
                  </p>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// Cart Item Component
// -----------------------------------------------------------------------------

function CartItem({ item, onUpdateQuantity, onRemove }: {
  item: CartItemWithProduct;
  onUpdateQuantity: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
}) {
  const isAvailable = item.product?.availabilityStatus === 'Available';
  const unavailableLabel = item.product?.availabilityStatus === 'Discontinued'
    ? 'No longer in catalog'
    : 'Out of Stock';

  return (
    <div className="p-6 flex gap-4" role="listitem">
      {/* Product Image */}
      <Link to={`/product/${item.productId}`} className="flex-shrink-0">
        <div className="relative w-24 h-24 rounded-lg overflow-hidden bg-warm-50">
          <img
            src={item.product?.imageReference || '/placeholder-cake.svg'}
            alt={item.product?.productName}
            className={cn('w-full h-full', getProductImageFitClass(item.product?.categoryId))}
          />
          {!isAvailable && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <Badge variant="error" className="text-xs">{unavailableLabel}</Badge>
            </div>
          )}
        </div>
      </Link>

      {/* Product Details */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <Link to={`/product/${item.productId}`}>
            <h3 className="font-medium text-charcoal-900 truncate">{item.product?.productName}</h3>
          </Link>
          <p className="text-body-sm text-text-muted mt-1 truncate">{item.product?.category?.categoryName}</p>
          <p className="text-body font-semibold text-primary mt-2">{formatCurrency(item.product?.price || 0)}</p>
        </div>

        {/* Quantity & Remove */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-3">
            <label className="label mb-0 text-body-sm">Qty:</label>
            <div className="flex items-center border border-border rounded-lg overflow-hidden">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onUpdateQuantity(item.cartItemId, item.quantity - 1)}
                disabled={item.quantity <= 1 || !isAvailable}
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </Button>
              <Input
                type="number"
                value={item.quantity}
                onChange={e => {
                  const val = Math.max(1, Math.min(20, parseInt(e.target.value) || 1));
                  onUpdateQuantity(item.cartItemId, val);
                }}
                className="w-16 text-center border-0 focus:ring-0 py-1.5"
                min={1}
                max={20}
                disabled={!isAvailable}
              />
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onUpdateQuantity(item.cartItemId, item.quantity + 1)}
                disabled={!isAvailable || item.quantity >= 20}
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove(item.cartItemId)}
            leftIcon={<Trash2 className="w-4 h-4 shrink-0" />}
            className="items-center gap-1.5 leading-none text-error hover:bg-rose-50"
            aria-label="Remove item"
          >
            Remove
          </Button>
        </div>
      </div>

      {/* Line Total */}
      <div className="flex-shrink-0 w-32 text-right sm:hidden">
        <p className="font-semibold text-primary">{formatCurrency(item.subtotalCalculation)}</p>
      </div>
    </div>
  );
}