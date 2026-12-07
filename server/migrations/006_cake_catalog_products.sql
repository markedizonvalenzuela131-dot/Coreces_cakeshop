-- Add the requested cakes once; refresh Strawberry Shortcake if it already exists.
INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-011', category.category_id, 'Vanilla Dream Cake',
  'Soft vanilla cake covered with creamy vanilla buttercream.', 600.00, 'Available',
  '/cakes/vanilla-dream-cake.jpg', JSON_ARRAY('/cakes/vanilla-dream-cake.jpg'), FALSE,
  'vanilla-dream-cake', 'Vanilla Dream Cake',
  'Soft vanilla cake covered with creamy vanilla buttercream.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-011'
       OR existing.slug = 'vanilla-dream-cake'
       OR (existing.product_name = 'Vanilla Dream Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-012', category.category_id, 'Red Velvet Cake',
  'Moist red velvet cake with smooth cream cheese frosting and red velvet crumbs.', 750.00, 'Available',
  '/cakes/red-velvet-cake.jpg', JSON_ARRAY('/cakes/red-velvet-cake.jpg'), FALSE,
  'red-velvet-cake', 'Red Velvet Cake',
  'Moist red velvet cake with smooth cream cheese frosting and red velvet crumbs.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-012'
       OR existing.slug = 'red-velvet-cake'
       OR (existing.product_name = 'Red Velvet Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-013', category.category_id, 'Cookies & Cream Cake',
  'Creamy vanilla cake with chocolate cookie crumbs, whipped frosting, and chocolate ganache.', 700.00, 'Available',
  '/cakes/cookies-and-cream-cake.jpg', JSON_ARRAY('/cakes/cookies-and-cream-cake.jpg'), FALSE,
  'cookies-and-cream-cake', 'Cookies & Cream Cake',
  'Creamy vanilla cake with chocolate cookie crumbs, whipped frosting, and chocolate ganache.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-013'
       OR existing.slug = 'cookies-and-cream-cake'
       OR (existing.product_name = 'Cookies & Cream Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-014', category.category_id, 'Ube Bliss Cake',
  'Soft ube-flavored cake covered with rich ube cream frosting and purple cake crumbs.', 700.00, 'Available',
  '/cakes/ube-bliss-cake.jpg', JSON_ARRAY('/cakes/ube-bliss-cake.jpg'), FALSE,
  'ube-bliss-cake', 'Ube Bliss Cake',
  'Soft ube-flavored cake covered with rich ube cream frosting and purple cake crumbs.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-014'
       OR existing.slug = 'ube-bliss-cake'
       OR (existing.product_name = 'Ube Bliss Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-015', category.category_id, 'Strawberry Shortcake',
  'Light sponge cake topped with fresh strawberries and smooth whipped cream.', 750.00, 'Available',
  '/cakes/strawberry-shortcake-catalog.jpg', JSON_ARRAY('/cakes/strawberry-shortcake-catalog.jpg'), FALSE,
  'strawberry-shortcake', 'Strawberry Shortcake',
  'Light sponge cake topped with fresh strawberries and smooth whipped cream.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-015'
       OR existing.slug = 'strawberry-shortcake'
       OR (existing.product_name = 'Strawberry Shortcake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-016', category.category_id, 'Mango Delight Cake',
  'Fluffy mango cake topped with mango cream, fresh mango pieces, and toasted almond flakes.', 750.00, 'Available',
  '/cakes/mango-delight-cake.jpg', JSON_ARRAY('/cakes/mango-delight-cake.jpg'), FALSE,
  'mango-delight-cake', 'Mango Delight Cake',
  'Fluffy mango cake topped with mango cream, fresh mango pieces, and toasted almond flakes.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-016'
       OR existing.slug = 'mango-delight-cake'
       OR (existing.product_name = 'Mango Delight Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-017', category.category_id, 'Black Forest Cake',
  'Chocolate cake layered with whipped cream and decorated with cherries and chocolate shavings.', 800.00, 'Available',
  '/cakes/black-forest-cake.jpg', JSON_ARRAY('/cakes/black-forest-cake.jpg'), FALSE,
  'black-forest-cake', 'Black Forest Cake',
  'Chocolate cake layered with whipped cream and decorated with cherries and chocolate shavings.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-017'
       OR existing.slug = 'black-forest-cake'
       OR (existing.product_name = 'Black Forest Cake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-018', category.category_id, 'Mocha Fudge Cake',
  'Coffee-flavored cake covered with mocha buttercream, chocolate ganache, and chocolate toppings.', 700.00, 'Available',
  '/cakes/mocha-fudge-cake.jpg', JSON_ARRAY('/cakes/mocha-fudge-cake.jpg'), FALSE,
  'mocha-fudge-cake', 'Mocha Fudge Cake',
  'Coffee-flavored cake covered with mocha buttercream, chocolate ganache, and chocolate toppings.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-018'
       OR existing.slug = 'mocha-fudge-cake'
       OR (existing.product_name = 'Mocha Fudge Cake' AND existing.category_id = category.category_id)
  );

UPDATE cake_products AS product
JOIN cake_categories AS category
  ON category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
SET product.category_id = category.category_id,
    product.product_name = 'Strawberry Shortcake',
    product.description = 'Light sponge cake topped with fresh strawberries and smooth whipped cream.',
    product.price = 750.00,
    product.image_reference = '/cakes/strawberry-shortcake-catalog.jpg',
    product.images = JSON_ARRAY('/cakes/strawberry-shortcake-catalog.jpg'),
    product.slug = 'strawberry-shortcake',
    product.meta_title = 'Strawberry Shortcake',
    product.meta_description = 'Light sponge cake topped with fresh strawberries and smooth whipped cream.'
WHERE product.slug = 'strawberry-shortcake'
   OR (product.product_name = 'Strawberry Shortcake' AND product.category_id = category.category_id);
