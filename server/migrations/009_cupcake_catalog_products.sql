-- Add the requested cupcakes once without duplicating matching catalog entries.
INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-034', category.category_id, 'Classic Vanilla Sprinkle Cupcake',
  'Soft vanilla cupcake with fluffy white buttercream and a colorful sprinkle mix. Simple, sweet, and timeless.',
  65.00, 'Available', '/cakes/classic-vanilla-sprinkle-cupcake.png',
  JSON_ARRAY('/cakes/classic-vanilla-sprinkle-cupcake.png'), FALSE,
  'classic-vanilla-sprinkle-cupcake', 'Classic Vanilla Sprinkle Cupcake',
  'Soft vanilla cupcake with fluffy white buttercream and a colorful sprinkle mix. Simple, sweet, and timeless.'
FROM cake_categories AS category
WHERE category.category_name = 'Cupcakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-034'
       OR existing.slug = 'classic-vanilla-sprinkle-cupcake'
       OR (existing.product_name = 'Classic Vanilla Sprinkle Cupcake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-035', category.category_id, 'Elegant Pink & Black Cupcake',
  'Decadent chocolate cupcake with creamy vanilla buttercream, dotted with black and soft pink sugar pearls. Minimalist and chic.',
  80.00, 'Available', '/cakes/elegant-pink-black-cupcake.png',
  JSON_ARRAY('/cakes/elegant-pink-black-cupcake.png'), FALSE,
  'elegant-pink-black-cupcake', 'Elegant Pink & Black Cupcake',
  'Decadent chocolate cupcake with creamy vanilla buttercream, dotted with black and soft pink sugar pearls. Minimalist and chic.'
FROM cake_categories AS category
WHERE category.category_name = 'Cupcakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-035'
       OR existing.slug = 'elegant-pink-black-cupcake'
       OR (existing.product_name = 'Elegant Pink & Black Cupcake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-036', category.category_id, 'Vanilla Funfetti Cupcake',
  'Soft vanilla cupcake with fluffy white buttercream and a shower of rainbow sprinkles. Bright, cheerful, and delicious.',
  70.00, 'Available', '/cakes/vanilla-funfetti-cupcake.png',
  JSON_ARRAY('/cakes/vanilla-funfetti-cupcake.png'), FALSE,
  'vanilla-funfetti-cupcake', 'Vanilla Funfetti Cupcake',
  'Soft vanilla cupcake with fluffy white buttercream and a shower of rainbow sprinkles. Bright, cheerful, and delicious.'
FROM cake_categories AS category
WHERE category.category_name = 'Cupcakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-036'
       OR existing.slug = 'vanilla-funfetti-cupcake'
       OR (existing.product_name = 'Vanilla Funfetti Cupcake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-037', category.category_id, 'Sweetheart Cupcake',
  'Chocolate cupcake with fluffy white buttercream, sparkling sugar pearls, and a plush red heart topper.',
  85.00, 'Available', '/cakes/sweetheart-cupcake.png',
  JSON_ARRAY('/cakes/sweetheart-cupcake.png', '/cakes/sweetheart-cupcake-alt.png'), FALSE,
  'sweetheart-cupcake', 'Sweetheart Cupcake',
  'Chocolate cupcake with fluffy white buttercream, sparkling sugar pearls, and a plush red heart topper.'
FROM cake_categories AS category
WHERE category.category_name = 'Cupcakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-037'
       OR existing.slug = 'sweetheart-cupcake'
       OR (existing.product_name = 'Sweetheart Cupcake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-038', category.category_id, 'Fresh Strawberry Cupcake',
  'Light vanilla cupcake with strawberry-infused buttercream, topped with a fresh strawberry slice and a tiny edible flower. Naturally lovely.',
  90.00, 'Available', '/cakes/fresh-strawberry-cupcake.png',
  JSON_ARRAY('/cakes/fresh-strawberry-cupcake.png'), FALSE,
  'fresh-strawberry-cupcake', 'Fresh Strawberry Cupcake',
  'Light vanilla cupcake with strawberry-infused buttercream, topped with a fresh strawberry slice and a tiny edible flower. Naturally lovely.'
FROM cake_categories AS category
WHERE category.category_name = 'Cupcakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-038'
       OR existing.slug = 'fresh-strawberry-cupcake'
       OR (existing.product_name = 'Fresh Strawberry Cupcake' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-039', category.category_id, 'Mocha Espresso Cupcake',
  'Coffee-infused chocolate cupcake with silky caramel-mocha buttercream, crowned with a smooth chocolate coffee bean candy. For coffee lovers.',
  85.00, 'Available', '/cakes/mocha-espresso-cupcake.png',
  JSON_ARRAY('/cakes/mocha-espresso-cupcake.png'), FALSE,
  'mocha-espresso-cupcake', 'Mocha Espresso Cupcake',
  'Coffee-infused chocolate cupcake with silky caramel-mocha buttercream, crowned with a smooth chocolate coffee bean candy. For coffee lovers.'
FROM cake_categories AS category
WHERE category.category_name = 'Cupcakes' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-039'
       OR existing.slug = 'mocha-espresso-cupcake'
       OR (existing.product_name = 'Mocha Espresso Cupcake' AND existing.category_id = category.category_id)
  );