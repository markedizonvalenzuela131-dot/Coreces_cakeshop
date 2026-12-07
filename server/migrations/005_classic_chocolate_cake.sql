-- Add Classic Chocolate Cake to existing catalogs without duplicating it on retries.
INSERT INTO cake_products (
  product_id,
  category_id,
  product_name,
  description,
  price,
  availability_status,
  image_reference,
  images,
  featured,
  slug,
  meta_title,
  meta_description
)
SELECT
  'prod-010',
  category.category_id,
  'Classic Chocolate Cake',
  'Rich chocolate cake topped with smooth chocolate ganache and chocolate shavings.',
  650.00,
  'Available',
  '/cakes/classic-chocolate-cake.jpg',
  JSON_ARRAY('/cakes/classic-chocolate-cake.jpg'),
  TRUE,
  'classic-chocolate-cake',
  'Classic Chocolate Cake',
  'Rich chocolate cake topped with smooth chocolate ganache and chocolate shavings.'
FROM cake_categories AS category
WHERE category.category_name = 'Celebration Cakes'
  AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1
    FROM cake_products AS existing
    WHERE existing.slug = 'classic-chocolate-cake'
       OR (existing.product_name = 'Classic Chocolate Cake' AND existing.category_id = category.category_id)
  );
