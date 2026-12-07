// ============================================================================
// CorecesCake Bakery - Home Page
// ============================================================================

import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Truck, Shield, Heart, Sparkles, Cake } from 'lucide-react';
import { Button, LinkButton, Input } from '@/components/ui';
import { Card } from '@/components/ui';
import { ProductCard } from '@/components/products';
import { useCart, useFavorites } from '@/context';
import { toast } from '@/context';
import { useProducts } from '@/hooks/useProducts';
import { MOCK_CATEGORIES } from '@/data/mockData';
import type { ProductRecord } from '@/data/mockData.types';
import { formatCurrency } from '@/lib/utils';

// -----------------------------------------------------------------------------
// Static configuration (not dependent on product data)
// -----------------------------------------------------------------------------

const categoryImages: Record<string, string> = {
  'Celebration Cakes': '/cakes/black-forest-cake.jpg',
  'Wedding Cakes': '/cakes/white-wedding.jpg',
  Cupcakes: '/cakes/fresh-muffins.jpg',
  Pastries: '/cakes/strawberry-shortcake.jpg',
};

const features = [
  {
    icon: Truck,
    title: 'Fresh Daily',
    description: 'Baked fresh every morning with premium ingredients',
  },
  {
    icon: Shield,
    title: 'Quality Guaranteed',
    description: "100% satisfaction or we'll make it right",
  },
  {
    icon: Heart,
    title: 'Made with Love',
    description: 'Handcrafted by our passionate bakers',
  },
  {
    icon: Sparkles,
    title: 'Custom Designs',
    description: 'Personalized cakes for your special moments',
  },
];

// Product ID constants for each homepage section
// These define which products SHOULD appear in each section
// The actual products are fetched reactively via useProducts hook
const HERO_CAROUSEL_PRODUCT_SLUGS = ['classic-chocolate-cake', 'mango-delight-cake', 'cookies-and-cream-cake'] as const;
const FEATURED_PRODUCT_SLUGS = ['vanilla-dream-cake', 'red-velvet-cake', 'strawberry-shortcake'] as const;
const SEASONAL_PRODUCT_SLUGS = [
  'red-velvet-heart-cake',
  'mothers-floral-cake',
  'christmas-chocolate-cake',
  'halloween-spider-web-cake',
] as const;

// -----------------------------------------------------------------------------
// Hero Section
// -----------------------------------------------------------------------------

function Hero({ homepageCarouselProducts }: { homepageCarouselProducts: ProductRecord[] }) {
  const [activeSlide, setActiveSlide] = React.useState(0);
  const [carouselPaused, setCarouselPaused] = React.useState(false);
  const activeProduct = homepageCarouselProducts[activeSlide];

  // Handle empty carousel - useEffect must be called unconditionally for React hooks rules
  React.useEffect(() => {
    if (carouselPaused || homepageCarouselProducts.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const timer = window.setInterval(() => {
      setActiveSlide(current => (current + 1) % homepageCarouselProducts.length);
    }, 5500);

    return () => window.clearInterval(timer);
  }, [carouselPaused, homepageCarouselProducts.length]);

  // Show fallback instead of null when no products
  if (homepageCarouselProducts.length === 0) {
    return (
      <section className="customer-hero relative overflow-hidden bg-gradient-to-br from-warm-50 via-cream-50 to-white py-12 text-charcoal-900 sm:py-16 lg:py-20 dark:text-charcoal-50">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-primary-light/60 blur-3xl" />
        <div className="container-page">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
            <div className="relative z-10 max-w-2xl">
              <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/10 bg-white/80 px-4 py-2 text-body-sm font-medium text-primary shadow-sm dark:border-border dark:bg-charcoal-800 dark:text-accent">
                <Cake className="h-4 w-4" />
                Freshly baked for your special moments
              </span>

              <h1 className="mb-5 text-display-xl font-display font-medium text-charcoal-900 text-balance dark:text-charcoal-50">
                A little sweetness for your{' '}
                <span className="text-primary dark:text-accent">big moments.</span>
              </h1>

              <p className="mb-8 max-w-xl text-body-lg text-text-secondary text-pretty dark:text-charcoal-200">
                Celebrate birthdays, weddings, and everything in between with handcrafted cakes
                made fresh and finished with care.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row">
                <LinkButton to="/catalog" size="lg" rightIcon={<ArrowRight className="h-5 w-5" />}>
                  Find Your Favorite
                </LinkButton>
                <LinkButton
                  to="/custom-cake"
                  variant="outline"
                  size="lg"
                  className="dark:border-border-strong dark:bg-charcoal-800 dark:text-charcoal-50 dark:hover:bg-charcoal-700"
                >
                  Create a Custom Cake
                </LinkButton>
              </div>

              <p className="mt-6 text-body-sm text-text-muted dark:text-charcoal-300">
                Small-batch baking, beautiful designs, and a whole lot of love in every slice.
              </p>
            </div>
            <div className="relative mx-auto w-full max-w-xl aspect-[4/3] overflow-hidden rounded-[2rem] border-4 border-white bg-charcoal-100 shadow-2xl dark:border-charcoal-700">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-text-muted p-8">
                  <Cake className="w-16 h-16 mx-auto mb-4 text-primary/30" />
                  <p className="text-body">No featured cakes available</p>
                  <p className="text-body-sm">Add products in admin to display here</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const showPreviousCake = () => {
    setActiveSlide(current => (current - 1 + homepageCarouselProducts.length) % homepageCarouselProducts.length);
  };

  const showNextCake = () => {
    setActiveSlide(current => (current + 1) % homepageCarouselProducts.length);
  };

  return (
    <section className="customer-hero relative overflow-hidden bg-gradient-to-br from-warm-50 via-cream-50 to-white py-12 text-charcoal-900 sm:py-16 lg:py-20 dark:text-charcoal-50">
      <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-primary-light/60 blur-3xl" />
      <div className="container-page">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="relative z-10 max-w-2xl">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/10 bg-white/80 px-4 py-2 text-body-sm font-medium text-primary shadow-sm dark:border-border dark:bg-charcoal-800 dark:text-accent">
              <Cake className="h-4 w-4" />
              Freshly baked for your special moments
            </span>

            <h1 className="mb-5 text-display-xl font-display font-medium text-charcoal-900 text-balance dark:text-charcoal-50">
              A little sweetness for your{' '}
              <span className="text-primary dark:text-accent">big moments.</span>
            </h1>

            <p className="mb-8 max-w-xl text-body-lg text-text-secondary text-pretty dark:text-charcoal-200">
              Celebrate birthdays, weddings, and everything in between with handcrafted cakes
              made fresh and finished with care.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <LinkButton to="/catalog" size="lg" rightIcon={<ArrowRight className="h-5 w-5" />}>
                Find Your Favorite
              </LinkButton>
              <LinkButton
                to="/custom-cake"
                variant="outline"
                size="lg"
                className="dark:border-border-strong dark:bg-charcoal-800 dark:text-charcoal-50 dark:hover:bg-charcoal-700"
              >
                Create a Custom Cake
              </LinkButton>
            </div>

            <p className="mt-6 text-body-sm text-text-muted dark:text-charcoal-300">
              Small-batch baking, beautiful designs, and a whole lot of love in every slice.
            </p>
          </div>

          {activeProduct && (
            <div
              className="relative mx-auto w-full max-w-xl"
              onMouseEnter={() => setCarouselPaused(true)}
              onMouseLeave={() => setCarouselPaused(false)}
              onFocusCapture={() => setCarouselPaused(true)}
              onBlurCapture={event => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                  setCarouselPaused(false);
                }
              }}
              aria-roledescription="carousel"
              aria-label="Our three customer-favorite cakes"
            >
              <div className="absolute -right-6 -top-6 h-36 w-36 rounded-full bg-primary-light/80 sm:h-48 sm:w-48" />
              <div className="absolute -bottom-8 -left-6 h-40 w-40 rounded-full bg-accent/40 blur-2xl" />
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border-4 border-white bg-charcoal-900 shadow-2xl dark:border-charcoal-700">
                <img
                  key={activeProduct.productId}
                  src={activeProduct.imageReference || '/placeholder-cake.svg'}
                  alt={activeProduct.productName}
                  className="absolute inset-0 h-full w-full object-cover animate-fade-in"
                  loading="eager"
                  onError={event => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/placeholder-cake.svg';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900 via-charcoal-900/45 to-transparent" />

                <button
                  type="button"
                  onClick={showPreviousCake}
                  disabled={homepageCarouselProducts.length < 2}
                  className="absolute left-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal-900/65 text-white shadow-lg transition hover:bg-primary disabled:opacity-50 sm:left-4"
                  aria-label="Show previous cake"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={showNextCake}
                  disabled={homepageCarouselProducts.length < 2}
                  className="absolute right-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal-900/65 text-white shadow-lg transition hover:bg-primary disabled:opacity-50 sm:right-4"
                  aria-label="Show next cake"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>

                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white sm:p-7">
                  <div key={`${activeProduct.productId}-details`} className="min-w-0 animate-fade-in">
                    <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 text-caption font-medium text-white backdrop-blur">
                      <Sparkles className="h-3.5 w-3.5" />
                      Customer favorite
                    </span>
                    <h2 className="line-clamp-2 font-display text-heading-lg font-semibold leading-tight text-white sm:text-display-sm">
                      {activeProduct.productName}
                    </h2>
                    <p className="mt-1 text-body-sm font-medium text-white/90">
                      {formatCurrency(activeProduct.price)} <span className="text-white/70">· {activeProduct.categoryName}</span>
                    </p>
                    <Link
                      to={`/product/${activeProduct.productId}`}
                      className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-body-sm font-semibold text-charcoal-900 transition hover:bg-cream-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-charcoal-900"
                    >
                      View cake <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                  <div className="mb-1 flex shrink-0 items-center gap-1.5" aria-label={`Slide ${activeSlide + 1} of ${homepageCarouselProducts.length}`}>
                    {homepageCarouselProducts.map((product, index) => (
                      <button
                        key={product.productId}
                        type="button"
                        onClick={() => setActiveSlide(index)}
                        className={`h-2.5 rounded-full transition-all ${index === activeSlide ? 'w-7 bg-white' : 'w-2.5 bg-white/55 hover:bg-white/80'}`}
                        aria-label={`Show cake ${index + 1}: ${product.productName}`}
                        aria-current={index === activeSlide ? 'true' : undefined}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="sr-only" aria-live="polite">
                Showing {activeProduct.productName}, cake {activeSlide + 1} of {homepageCarouselProducts.length}.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Features Section
// -----------------------------------------------------------------------------

function Features() {
  return (
    <section className="section bg-white">
      <div className="container-page">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {features.map((feature, index) => (
            <Card key={index} variant="hover" padding="lg" className="text-center">
              <div className="w-14 h-14 mx-auto mb-4 rounded-xl bg-primary-light flex items-center justify-center">
                <feature.icon className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-heading-sm font-medium text-charcoal-900 mb-2">{feature.title}</h3>
              <p className="text-body-sm text-text-muted">{feature.description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Categories Section
// -----------------------------------------------------------------------------

interface CategoriesProps {
  categories: Array<{ id: string; name: string; description: string; image: string; count: number }>;
}

function Categories({ categories }: CategoriesProps) {
  return (
    <section className="section bg-warm-50">
      <div className="container-page">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-display-md font-display font-medium text-charcoal-900 mb-4">Shop by Category</h2>
          <p className="text-body text-text-secondary">Find the perfect cake for every occasion</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((category) => (
            <Link key={category.id} to={`/catalog?category=${category.id}`} className="group">
              <Card variant="hover" className="overflow-hidden h-full">
                <div className="relative aspect-[4/3] overflow-hidden bg-charcoal-100">
                  <img
                    src={category.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-slow group-hover:scale-105"
                    onError={event => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = '/placeholder-cake.svg';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-charcoal-900/35 via-transparent to-transparent" />
                </div>
                <div className="p-5">
                  <h3 className="text-heading-sm font-medium text-charcoal-900 group-hover:text-primary transition-colors">
                    {category.name}
                  </h3>
                  <p className="text-body-sm text-text-muted mt-1">{category.description}</p>
                  <p className="text-caption text-text-muted mt-3">{category.count} products</p>
                </div>
              </Card>
            </Link>
          ))}
        </div>

        <div className="text-center mt-10">
          <LinkButton to="/catalog" variant="outline" rightIcon={<ArrowRight className="w-5 h-5" />}>
            View All Categories
          </LinkButton>
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Featured Products Section
// -----------------------------------------------------------------------------

interface FeaturedProductsProps {
  products: ProductRecord[];
  onAddToCart: (product: ProductRecord) => void;
  onViewDetails: (product: ProductRecord) => void;
  onToggleFavorite: (product: ProductRecord) => void;
  isFavorite: (productId: string) => boolean;
}

function FeaturedProducts({ products, onAddToCart, onViewDetails, onToggleFavorite, isFavorite }: FeaturedProductsProps) {
  return (
    <section className="section bg-white">
      <div className="container-page">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-display-md font-display font-medium text-charcoal-900">Featured Cakes</h2>
            <p className="text-body text-text-muted mt-1">Our most loved creations</p>
          </div>
          <LinkButton to="/catalog" variant="ghost" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
            View All
          </LinkButton>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.productId}
              product={product}
              variant="featured"
              onAddToCart={() => onAddToCart(product)}
              onViewDetails={() => onViewDetails(product)}
              onToggleFavorite={() => onToggleFavorite(product)}
              isFavorite={isFavorite(product.productId)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Seasonal Specialties Section
// -----------------------------------------------------------------------------

interface SeasonalSpecialtiesProps {
  products: ProductRecord[];
  onAddToCart: (product: ProductRecord) => void;
  onViewDetails: (product: ProductRecord) => void;
  onToggleFavorite: (product: ProductRecord) => void;
  isFavorite: (productId: string) => boolean;
}

function SeasonalSpecialties({ products, onAddToCart, onViewDetails, onToggleFavorite, isFavorite }: SeasonalSpecialtiesProps) {
  return (
    <section className="section bg-warm-50">
      <div className="container-page">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-display-md font-display font-medium text-charcoal-900">Seasonal Specialties</h2>
            <p className="text-body text-text-muted mt-1">Limited-time flavors for every celebration</p>
          </div>
          <LinkButton to="/catalog?category=seasonal" variant="ghost" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
            View All Seasonal
          </LinkButton>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.productId}
              product={product}
              variant="featured"
              onAddToCart={() => onAddToCart(product)}
              onViewDetails={() => onViewDetails(product)}
              onToggleFavorite={() => onToggleFavorite(product)}
              isFavorite={isFavorite(product.productId)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// CTA Section
// -----------------------------------------------------------------------------

function CTA() {
  return (
    <section className="section bg-background">
      <div className="container-page">
        <Card className="relative overflow-hidden border-border-strong bg-surface text-text-primary shadow-elevated">
          <div className="relative max-w-3xl">
            <h2 className="text-display-md font-display font-medium text-text-primary mb-4">Ready for Something Special?</h2>
            <p className="text-body-lg text-text-secondary mb-8">
              Let us create a custom cake that tells your story. From elegant weddings to fun birthdays,
              our bakers bring your vision to life.
            </p>
            <LinkButton to="/custom-cake" variant="secondary" size="lg" rightIcon={<ArrowRight className="w-5 h-5" />}>
              Design Your Cake
            </LinkButton>
          </div>
        </Card>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Testimonials Section
// -----------------------------------------------------------------------------

function Testimonials() {
  const testimonials = [
    {
      quote: 'The chocolate fudge cake was absolutely divine! Moist, rich, and the perfect sweetness. My daughter\'s birthday was made perfect.',
      author: 'AZXEL RECTO',
      occasion: 'Birthday Party',
      rating: 5,
    },
    {
      quote: 'We ordered a custom wedding cake and it exceeded all expectations. Beautiful design, incredible taste, and delivered on time.',
      author: 'MARIA LOPEZ',
      occasion: 'Wedding',
      rating: 5,
    },
    {
      quote: 'Best ube cheesecake I\'ve ever had! The ube flavor is authentic and the texture is perfectly creamy. Will definitely order again.',
      author: 'JAMES REYES',
      occasion: 'Anniversary',
      rating: 5,
    },
  ];

  return (
    <section className="section bg-white">
      <div className="container-page">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-display-md font-display font-medium text-charcoal-900 mb-4">Loved by Our Customers</h2>
          <p className="text-body text-text-secondary">See what people are saying about CorecesCake</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((testimonial, index) => (
            <Card key={index} variant="hover" padding="lg" className="h-full">
              <div className="flex gap-1 mb-4">
                {Array.from({ length: testimonial.rating }, (_, i) => (
                  <svg key={i} className="w-5 h-5 text-warm-500" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="text-body text-text-secondary mb-6">&ldquo;{testimonial.quote}&rdquo;</p>
              <div>
                <p className="font-medium text-charcoal-900">{testimonial.author}</p>
                <p className="text-body-sm text-text-muted">{testimonial.occasion}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Newsletter Section
// -----------------------------------------------------------------------------

function Newsletter() {
  const [email, setEmail] = React.useState('');

  const handleSubscribe = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    try {
      const saved = JSON.parse(localStorage.getItem('corecescake-newsletter') || '[]') as string[];
      if (saved.includes(normalizedEmail)) {
        toast.info('You are already subscribed.');
        return;
      }
      localStorage.setItem('corecescake-newsletter', JSON.stringify([...saved, normalizedEmail]));
      toast.success('Thanks for subscribing!');
      setEmail('');
    } catch (error) {
      console.error('Could not save newsletter subscription:', error);
      toast.error('Could not save your subscription. Please try again.');
    }
  };

  return (
    <section className="section bg-warm-50">
      <div className="container-page">
        <Card className="bg-white border-border p-8 md:p-12 text-center max-w-2xl mx-auto">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-primary-light flex items-center justify-center">
            <svg className="w-8 h-8 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h2 className="text-display-sm font-display font-medium text-charcoal-900 mb-3">Stay Updated</h2>
          <p className="text-body text-text-muted mb-6">Get the latest cake designs, seasonal specials, and exclusive offers delivered to your inbox.</p>
          <form className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto" onSubmit={handleSubscribe}>
            <Input
              type="email"
              placeholder="Enter your email"
              className="flex-1"
              aria-label="Email address"
              value={email}
              onChange={event => setEmail(event.target.value)}
              required
            />
            <Button type="submit">Subscribe</Button>
          </form>
          <p className="text-caption text-text-muted mt-4">No spam, unsubscribe anytime.</p>
        </Card>
      </div>
    </section>
  );
}

// -----------------------------------------------------------------------------
// Home Page Export
// -----------------------------------------------------------------------------

export function Home() {
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toggleFavorite, isFavorite } = useFavorites();

  // Get reactive product data - updates automatically when products are added/removed in admin
  const { products: allProducts, categories: productCategories } = useProducts();

  const handleAddToCart = (product: ProductRecord) => {
    addItem(product, 1);
  };

  const handleViewDetails = (product: ProductRecord) => {
    navigate(`/product/${product.productId}`);
  };

  // Derive homepage product arrays from current product data
  // This ensures deleted products automatically disappear from homepage
  const homepageCarouselProducts = useMemo((): ProductRecord[] =>
    HERO_CAROUSEL_PRODUCT_SLUGS
      .map(slug => allProducts.find(product => product.slug === slug))
      .filter((product): product is ProductRecord => product !== undefined && product.availabilityStatus === 'Available'),
    [allProducts]
  );

  const featuredProducts = useMemo((): ProductRecord[] =>
    FEATURED_PRODUCT_SLUGS
      .map(slug => allProducts.find(product => product.slug === slug))
      .filter((product): product is ProductRecord => product !== undefined && product.availabilityStatus === 'Available'),
    [allProducts]
  );

  const seasonalProducts = useMemo((): ProductRecord[] =>
    SEASONAL_PRODUCT_SLUGS
      .map(slug => allProducts.find(product => product.slug === slug))
      .filter((product): product is ProductRecord => product !== undefined && product.availabilityStatus === 'Available'),
    [allProducts]
  );

  const categories = useMemo(() =>
    productCategories.slice(0, 4).map(category => ({
      id: category.categoryId,
      name: category.categoryName,
      description: MOCK_CATEGORIES.find(item => item.categoryName === category.categoryName)?.description
        ?? `Browse our ${category.categoryName.toLowerCase()} selection.`,
      image: categoryImages[category.categoryName] ?? '/placeholder-cake.svg',
      count: allProducts.filter(product => product.categoryId === category.categoryId).length,
    })),
    [productCategories, allProducts]
  );

  return (
    <>
      <Hero homepageCarouselProducts={homepageCarouselProducts} />
      <Features />
      <Categories categories={categories} />
      <FeaturedProducts
        products={featuredProducts}
        onAddToCart={handleAddToCart}
        onViewDetails={handleViewDetails}
        onToggleFavorite={toggleFavorite}
        isFavorite={isFavorite}
      />
      <SeasonalSpecialties
        products={seasonalProducts}
        onAddToCart={handleAddToCart}
        onViewDetails={handleViewDetails}
        onToggleFavorite={toggleFavorite}
        isFavorite={isFavorite}
      />
      <Testimonials />
      <CTA />
      <Newsletter />
    </>
  );
}