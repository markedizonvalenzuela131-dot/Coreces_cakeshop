-- Add the requested wedding cakes once without duplicating matching catalog entries.
INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-019', category.category_id, 'Classic White Wedding Cake',
  'A traditional multi-tier white cake decorated with elegant white frosting and flowers. Perfect for a simple and classy wedding.',
  5000.00, 'Available', '/cakes/classic-white-wedding-cake.png',
  JSON_ARRAY('/cakes/classic-white-wedding-cake.png'), FALSE,
  'classic-white-wedding-cake', 'Classic White Wedding Cake',
  'A traditional multi-tier white cake decorated with elegant white frosting and flowers. Perfect for a simple and classy wedding.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-019'
       OR existing.slug = 'classic-white-wedding-cake'
       OR (existing.product_name = 'Classic White Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-020', category.category_id, 'Rustic Wedding Cake',
  'A simple cake with natural-looking frosting and floral decorations. It is perfect for outdoor and garden weddings.',
  3500.00, 'Available', '/cakes/rustic-wedding-cake.png',
  JSON_ARRAY('/cakes/rustic-wedding-cake.png'), FALSE,
  'rustic-wedding-cake', 'Rustic Wedding Cake',
  'A simple cake with natural-looking frosting and floral decorations. It is perfect for outdoor and garden weddings.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-020'
       OR existing.slug = 'rustic-wedding-cake'
       OR (existing.product_name = 'Rustic Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-021', category.category_id, 'Gold Luxury Wedding Cake',
  'An elegant cake decorated with gold details and smooth frosting. It gives a luxurious appearance to the wedding celebration.',
  5999.00, 'Available', '/cakes/gold-luxury-wedding-cake.png',
  JSON_ARRAY('/cakes/gold-luxury-wedding-cake.png'), FALSE,
  'gold-luxury-wedding-cake', 'Gold Luxury Wedding Cake',
  'An elegant cake decorated with gold details and smooth frosting. It gives a luxurious appearance to the wedding celebration.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-021'
       OR existing.slug = 'gold-luxury-wedding-cake'
       OR (existing.product_name = 'Gold Luxury Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-022', category.category_id, 'Floral Wedding Cake',
  'A beautiful cake decorated with edible flowers or fresh flowers in different colors. It adds a romantic design to the wedding.',
  3500.00, 'Available', '/cakes/floral-wedding-cake.png',
  JSON_ARRAY('/cakes/floral-wedding-cake.png'), FALSE,
  'floral-wedding-cake', 'Floral Wedding Cake',
  'A beautiful cake decorated with edible flowers or fresh flowers in different colors. It adds a romantic design to the wedding.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-022'
       OR existing.slug = 'floral-wedding-cake'
       OR (existing.product_name = 'Floral Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-023', category.category_id, 'Minimalist Wedding Cake',
  'A simple and clean-looking cake with smooth frosting and minimal decorations. Perfect for small and intimate weddings.',
  3000.00, 'Available', '/cakes/minimalist-wedding-cake.png',
  JSON_ARRAY('/cakes/minimalist-wedding-cake.png'), FALSE,
  'minimalist-wedding-cake', 'Minimalist Wedding Cake',
  'A simple and clean-looking cake with smooth frosting and minimal decorations. Perfect for small and intimate weddings.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-023'
       OR existing.slug = 'minimalist-wedding-cake'
       OR (existing.product_name = 'Minimalist Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-024', category.category_id, 'White Buttercream Wedding Cake',
  'A three-tier vanilla cake covered with smooth buttercream frosting and decorated with fresh white roses. It has a simple and elegant design.',
  3500.00, 'Available', '/cakes/white-buttercream-wedding-cake.png',
  JSON_ARRAY('/cakes/white-buttercream-wedding-cake.png'), FALSE,
  'white-buttercream-wedding-cake', 'White Buttercream Wedding Cake',
  'A three-tier vanilla cake covered with smooth buttercream frosting and decorated with fresh white roses. It has a simple and elegant design.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-024'
       OR existing.slug = 'white-buttercream-wedding-cake'
       OR (existing.product_name = 'White Buttercream Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-025', category.category_id, 'Pastel Pink Wedding Cake',
  'A two-tier vanilla cake with light pink buttercream frosting and small flower decorations. It gives a soft and romantic look.',
  2500.00, 'Available', '/cakes/pastel-pink-wedding-cake.png',
  JSON_ARRAY('/cakes/pastel-pink-wedding-cake.png'), FALSE,
  'pastel-pink-wedding-cake', 'Pastel Pink Wedding Cake',
  'A two-tier vanilla cake with light pink buttercream frosting and small flower decorations. It gives a soft and romantic look.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-025'
       OR existing.slug = 'pastel-pink-wedding-cake'
       OR (existing.product_name = 'Pastel Pink Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-026', category.category_id, 'Small Classic White Wedding Cake',
  'A soft vanilla cake covered with smooth white buttercream frosting and decorated with simple white floral designs.',
  600.00, 'Available', '/cakes/small-classic-white-wedding-cake.png',
  JSON_ARRAY('/cakes/small-classic-white-wedding-cake.png'), FALSE,
  'small-classic-white-wedding-cake', 'Small Classic White Wedding Cake',
  'A soft vanilla cake covered with smooth white buttercream frosting and decorated with simple white floral designs.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-026'
       OR existing.slug = 'small-classic-white-wedding-cake'
       OR (existing.product_name = 'Small Classic White Wedding Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-027', category.category_id, 'Champagne Wedding Cake',
  'A round cake with champagne-colored buttercream, pearl decorations, and elegant details.',
  650.00, 'Available', '/cakes/champagne-wedding-cake.png',
  JSON_ARRAY('/cakes/champagne-wedding-cake.png'), FALSE,
  'champagne-wedding-cake', 'Champagne Wedding Cake',
  'A round cake with champagne-colored buttercream, pearl decorations, and elegant details.'
FROM cake_categories AS category
WHERE category.category_name = 'Wedding Cakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-027'
       OR existing.slug = 'champagne-wedding-cake'
       OR (existing.product_name = 'Champagne Wedding Cake' AND existing.category_id = category.category_id)
  );
