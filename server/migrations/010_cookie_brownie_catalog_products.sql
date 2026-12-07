-- Add the requested cookies and brownies once without duplicating matching catalog entries.
INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-040', category.category_id, 'Chocolate Crinkle Cookie',
  'Soft, fudgy chocolate cookie dusted with powdered sugar. Light on the outside, chewy on the inside — a timeless classic.',
  20.00, 'Available', '/cakes/chocolate-crinkle-cookie.png',
  JSON_ARRAY('/cakes/chocolate-crinkle-cookie.png'), FALSE,
  'chocolate-crinkle-cookie', 'Chocolate Crinkle Cookie',
  'Soft, fudgy chocolate cookie dusted with powdered sugar. Light on the outside, chewy on the inside — a timeless classic.'
FROM cake_categories AS category
WHERE category.category_name = 'Cookies & Brownies' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-040'
       OR existing.slug = 'chocolate-crinkle-cookie'
       OR (existing.product_name = 'Chocolate Crinkle Cookie' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-041', category.category_id, 'Classic Fudge Brownie',
  'Dense, moist chocolate brownie with a glossy fudge glaze and chocolate chips on top. Pure chocolate satisfaction.',
  30.00, 'Available', '/cakes/classic-fudge-brownie.png',
  JSON_ARRAY('/cakes/classic-fudge-brownie.png'), FALSE,
  'classic-fudge-brownie', 'Classic Fudge Brownie',
  'Dense, moist chocolate brownie with a glossy fudge glaze and chocolate chips on top. Pure chocolate satisfaction.'
FROM cake_categories AS category
WHERE category.category_name = 'Cookies & Brownies' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-041'
       OR existing.slug = 'classic-fudge-brownie'
       OR (existing.product_name = 'Classic Fudge Brownie' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-042', category.category_id, 'Cookies & Cream Brownie',
  'Fudgy chocolate brownie layered with Oreo cookie pieces and sweet cream filling. Rich, creamy, and crunchy in every bite.',
  30.00, 'Available', '/cakes/cookies-and-cream-brownie.png',
  JSON_ARRAY('/cakes/cookies-and-cream-brownie.png'), FALSE,
  'cookies-and-cream-brownie', 'Cookies & Cream Brownie',
  'Fudgy chocolate brownie layered with Oreo cookie pieces and sweet cream filling. Rich, creamy, and crunchy in every bite.'
FROM cake_categories AS category
WHERE category.category_name = 'Cookies & Brownies' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-042'
       OR existing.slug = 'cookies-and-cream-brownie'
       OR (existing.product_name = 'Cookies & Cream Brownie' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-043', category.category_id, 'S''mores Stuffed Cookie',
  'Golden graham cookie packed with toasted marshmallow and melted chocolate.',
  30.00, 'Available', '/cakes/smores-stuffed-cookie.png',
  JSON_ARRAY('/cakes/smores-stuffed-cookie.png'), FALSE,
  'smores-stuffed-cookie', 'S''mores Stuffed Cookie',
  'Golden graham cookie packed with toasted marshmallow and melted chocolate.'
FROM cake_categories AS category
WHERE category.category_name = 'Cookies & Brownies' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-043'
       OR existing.slug = 'smores-stuffed-cookie'
       OR (existing.product_name = 'S''mores Stuffed Cookie' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-044', category.category_id, 'Classic Chocolate Chip Cookie',
  'Buttery golden cookie loaded with melty chocolate chips. Soft, chewy, and simply delicious.',
  30.00, 'Available', '/cakes/classic-chocolate-chip-cookie.png',
  JSON_ARRAY('/cakes/classic-chocolate-chip-cookie.png'), FALSE,
  'classic-chocolate-chip-cookie', 'Classic Chocolate Chip Cookie',
  'Buttery golden cookie loaded with melty chocolate chips. Soft, chewy, and simply delicious.'
FROM cake_categories AS category
WHERE category.category_name = 'Cookies & Brownies' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-044'
       OR existing.slug = 'classic-chocolate-chip-cookie'
       OR (existing.product_name = 'Classic Chocolate Chip Cookie' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-045', category.category_id, 'Fudgy Chocolate Brownie',
  'A rich and chewy chocolate brownie with a soft center, chocolate chunks, and a slightly crisp top.',
  35.00, 'Available', '/cakes/fudgy-chocolate-brownie.png',
  JSON_ARRAY('/cakes/fudgy-chocolate-brownie.png'), FALSE,
  'fudgy-chocolate-brownie', 'Fudgy Chocolate Brownie',
  'A rich and chewy chocolate brownie with a soft center, chocolate chunks, and a slightly crisp top.'
FROM cake_categories AS category
WHERE category.category_name = 'Cookies & Brownies' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-045'
       OR existing.slug = 'fudgy-chocolate-brownie'
       OR (existing.product_name = 'Fudgy Chocolate Brownie' AND existing.category_id = category.category_id)
  );