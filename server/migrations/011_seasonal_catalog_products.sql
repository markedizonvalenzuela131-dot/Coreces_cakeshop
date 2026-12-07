-- Add the five seasonal occasion categories and their 15 cakes idempotently.
INSERT INTO cake_categories (category_id, category_name, description, sort_order)
SELECT seasonal.category_id, seasonal.category_name, seasonal.description, seasonal.sort_order
FROM (
  SELECT 'cat-007' AS category_id, 'Valentine''s Day' AS category_name, 'Romantic cakes for Valentine''s Day' AS description, 7 AS sort_order
  UNION ALL SELECT 'cat-008', 'Mother''s Day', 'Special cakes for Mother''s Day', 8
  UNION ALL SELECT 'cat-009', 'Father''s Day', 'Special cakes for Father''s Day', 9
  UNION ALL SELECT 'cat-010', 'Christmas', 'Festive cakes for Christmas', 10
  UNION ALL SELECT 'cat-011', 'Halloween', 'Spooky cakes for Halloween', 11
) AS seasonal
WHERE NOT EXISTS (
  SELECT 1 FROM cake_categories AS existing
  WHERE existing.category_name = seasonal.category_name
     OR existing.category_id = seasonal.category_id
);

INSERT INTO cake_products (
  product_id, category_id, product_name, description, price, availability_status,
  image_reference, images, featured, slug, meta_title, meta_description
)
SELECT
  seasonal.product_id,
  category.category_id,
  seasonal.product_name,
  seasonal.description,
  seasonal.price,
  'Available',
  seasonal.image_reference,
  JSON_ARRAY(seasonal.image_reference),
  seasonal.featured,
  seasonal.slug,
  seasonal.product_name,
  seasonal.description
FROM (
  SELECT 'prod-046' AS product_id, 'Valentine''s Day' AS category_name, 'Red Velvet Heart Cake' AS product_name,
    'A soft red velvet cake with cream cheese filling and smooth white frosting. Decorated with small red hearts for Valentine''s Day.' AS description,
    799.00 AS price, '/cakes/seasonal/valentine-red-velvet-heart.png' AS image_reference, TRUE AS featured, 'red-velvet-heart-cake' AS slug
  UNION ALL SELECT 'prod-047', 'Valentine''s Day', 'Chocolate Strawberry Cake',
    'A rich chocolate cake filled with chocolate cream and topped with fresh strawberries and chocolate ganache.',
    750.00, '/cakes/seasonal/valentine-chocolate-strawberry.png', FALSE, 'chocolate-strawberry-cake'
  UNION ALL SELECT 'prod-048', 'Valentine''s Day', 'Pink Rose Buttercream Cake',
    'A vanilla cake with creamy filling, covered with light pink buttercream and decorated with beautiful piped frosting roses.',
    799.00, '/cakes/seasonal/valentine-pink-rose-buttercream.png', TRUE, 'pink-rose-buttercream-cake'
  UNION ALL SELECT 'prod-049', 'Mother''s Day', 'Mother''s Floral Cake',
    'A soft vanilla cake with whipped cream filling, covered with white buttercream and decorated with pink frosting flowers.',
    799.00, '/cakes/seasonal/mothers-floral.png', TRUE, 'mothers-floral-cake'
  UNION ALL SELECT 'prod-050', 'Mother''s Day', 'Mango Cream Cake',
    'A fluffy vanilla sponge cake filled with fresh mango slices and whipped cream. A sweet and fruity cake for Mother''s Day.',
    550.00, '/cakes/seasonal/mothers-mango-cream.png', FALSE, 'mango-cream-cake'
  UNION ALL SELECT 'prod-051', 'Mother''s Day', 'Lavender Celebration Cake',
    'A soft vanilla cake with creamy filling, covered with lavender-colored buttercream and decorated with small white flowers.',
    499.00, '/cakes/seasonal/mothers-lavender-celebration.png', FALSE, 'lavender-celebration-cake'
  UNION ALL SELECT 'prod-052', 'Father''s Day', 'Father''s Chocolate Drip Cake',
    'A moist chocolate cake covered with chocolate buttercream, glossy chocolate ganache, and chocolate pieces on top.',
    799.00, '/cakes/seasonal/fathers-chocolate-drip.png', TRUE, 'fathers-chocolate-drip-cake'
  UNION ALL SELECT 'prod-053', 'Father''s Day', 'Mocha Coffee Cake',
    'A soft chocolate and coffee-flavored cake with mocha buttercream and chocolate decorations. Perfect for fathers who enjoy coffee.',
    799.00, '/cakes/seasonal/fathers-mocha-coffee.png', FALSE, 'mocha-coffee-cake'
  UNION ALL SELECT 'prod-054', 'Father''s Day', 'Caramel Nut Cake',
    'A soft vanilla cake filled with caramel cream and topped with caramel drizzle and roasted nuts.',
    899.00, '/cakes/seasonal/fathers-caramel-nut.png', FALSE, 'caramel-nut-cake'
  UNION ALL SELECT 'prod-055', 'Christmas', 'Christmas Chocolate Cake',
    'A rich chocolate cake covered with chocolate frosting and decorated with red and green Christmas-themed buttercream details.',
    799.00, '/cakes/seasonal/christmas-chocolate.png', TRUE, 'christmas-chocolate-cake'
  UNION ALL SELECT 'prod-056', 'Christmas', 'Christmas Fruitcake',
    'A traditional holiday cake filled with raisins, dried fruits, cherries, and nuts. It has a rich and sweet flavor.',
    850.00, '/cakes/seasonal/christmas-fruitcake.png', FALSE, 'christmas-fruitcake'
  UNION ALL SELECT 'prod-057', 'Christmas', 'Snowy White Christmas Cake',
    'A soft vanilla cake covered with white buttercream and decorated with edible snowflakes, red berries, and green leaves.',
    799.00, '/cakes/seasonal/christmas-snowy-white.png', TRUE, 'snowy-white-christmas-cake'
  UNION ALL SELECT 'prod-058', 'Halloween', 'Halloween Spider Web Cake',
    'A chocolate cake covered with orange buttercream frosting and decorated with black chocolate spider webs and small edible spiders. Perfect for Halloween parties.',
    499.00, '/cakes/seasonal/halloween-spider-web.png', TRUE, 'halloween-spider-web-cake'
  UNION ALL SELECT 'prod-059', 'Halloween', 'Pumpkin Spice Cake',
    'A soft pumpkin-flavored cake filled with cream cheese frosting and covered with orange buttercream. Decorated with small pumpkin designs.',
    499.00, '/cakes/seasonal/halloween-pumpkin-spice.png', FALSE, 'pumpkin-spice-cake'
  UNION ALL SELECT 'prod-060', 'Halloween', 'Spooky Chocolate Cake',
    'A rich chocolate cake covered with dark purple and black buttercream, chocolate ganache, and cute ghost decorations.',
    499.00, '/cakes/seasonal/halloween-spooky-chocolate.png', FALSE, 'spooky-chocolate-cake'
) AS seasonal
JOIN cake_categories AS category
  ON category.category_name = seasonal.category_name
 AND category.is_active = TRUE
WHERE NOT EXISTS (
  SELECT 1 FROM cake_products AS existing
  WHERE existing.product_id = seasonal.product_id
     OR existing.slug = seasonal.slug
     OR (existing.product_name = seasonal.product_name AND existing.category_id = category.category_id)
);
