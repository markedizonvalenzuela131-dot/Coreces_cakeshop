-- Add the requested pastries once without duplicating matching catalog entries.
INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-028', category.category_id, 'Butter Croissant',
  'A flaky, golden-brown pastry made with buttery layers, baked until crisp on the outside and soft inside.',
  40.00, 'Available', '/cakes/butter-croissant.jpg',
  JSON_ARRAY('/cakes/butter-croissant.jpg'), FALSE,
  'butter-croissant', 'Butter Croissant',
  'A flaky, golden-brown pastry made with buttery layers, baked until crisp on the outside and soft inside.'
FROM cake_categories AS category
WHERE category.category_name = 'Pastries' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-028'
       OR existing.slug = 'butter-croissant'
       OR (existing.product_name = 'Butter Croissant' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-029', category.category_id, 'Chocolate Croissant',
  'A buttery, flaky croissant filled with rich chocolate, offering a delicious combination of crisp pastry and sweet chocolate.',
  60.00, 'Available', '/cakes/chocolate-croissant.jpg',
  JSON_ARRAY('/cakes/chocolate-croissant.jpg'), FALSE,
  'chocolate-croissant', 'Chocolate Croissant',
  'A buttery, flaky croissant filled with rich chocolate, offering a delicious combination of crisp pastry and sweet chocolate.'
FROM cake_categories AS category
WHERE category.category_name = 'Pastries' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-029'
       OR existing.slug = 'chocolate-croissant'
       OR (existing.product_name = 'Chocolate Croissant' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-030', category.category_id, 'Cinnamon Roll',
  'A soft, freshly baked roll filled with cinnamon sugar and topped with smooth cream cheese icing.',
  30.00, 'Available', '/cakes/cinnamon-roll.jpg',
  JSON_ARRAY('/cakes/cinnamon-roll.jpg'), FALSE,
  'cinnamon-roll', 'Cinnamon Roll',
  'A soft, freshly baked roll filled with cinnamon sugar and topped with smooth cream cheese icing.'
FROM cake_categories AS category
WHERE category.category_name = 'Pastries' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-030'
       OR existing.slug = 'cinnamon-roll'
       OR (existing.product_name = 'Cinnamon Roll' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-031', category.category_id, 'Blueberry Danish',
  'A golden, flaky Danish pastry filled with creamy cheese and topped with sweet blueberry filling.',
  50.00, 'Available', '/cakes/blueberry-danish.jpg',
  JSON_ARRAY('/cakes/blueberry-danish.jpg'), FALSE,
  'blueberry-danish', 'Blueberry Danish',
  'A golden, flaky Danish pastry filled with creamy cheese and topped with sweet blueberry filling.'
FROM cake_categories AS category
WHERE category.category_name = 'Pastries' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-031'
       OR existing.slug = 'blueberry-danish'
       OR (existing.product_name = 'Blueberry Danish' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-032', category.category_id, 'Chocolate Éclair',
  'A light choux pastry filled with smooth chocolate cream and finished with a glossy chocolate topping.',
  60.00, 'Available', '/cakes/chocolate-eclair.jpg',
  JSON_ARRAY('/cakes/chocolate-eclair.jpg'), FALSE,
  'chocolate-eclair', 'Chocolate Éclair',
  'A light choux pastry filled with smooth chocolate cream and finished with a glossy chocolate topping.'
FROM cake_categories AS category
WHERE category.category_name = 'Pastries' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-032'
       OR existing.slug = 'chocolate-eclair'
       OR (existing.product_name = 'Chocolate Éclair' AND existing.category_id = category.category_id)
  );

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  'prod-033', category.category_id, 'Classic Cream Puff',
  'A delicate, airy pastry filled with sweet vanilla cream and lightly dusted with powdered sugar.',
  50.00, 'Available', '/cakes/classic-cream-puff.jpg',
  JSON_ARRAY('/cakes/classic-cream-puff.jpg'), FALSE,
  'classic-cream-puff', 'Classic Cream Puff',
  'A delicate, airy pastry filled with sweet vanilla cream and lightly dusted with powdered sugar.'
FROM cake_categories AS category
WHERE category.category_name = 'Pastries' AND category.is_active = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM cake_products AS existing
    WHERE existing.product_id = 'prod-033'
       OR existing.slug = 'classic-cream-puff'
       OR (existing.product_name = 'Classic Cream Puff' AND existing.category_id = category.category_id)
  );
