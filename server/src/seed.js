import 'dotenv/config';
import { pool } from './db.js';

const categories = [
  ['cat-001', 'Celebration Cakes', 'Birthdays, anniversaries & special occasions', 1, null],
  ['cat-002', 'Wedding Cakes', 'Elegant multi-tiered masterpieces', 2, null],
  ['cat-003', 'Cupcakes', 'Perfect individual treats', 3, null],
  ['cat-004', 'Pastries', 'Fresh baked daily', 4, null],
  ['cat-005', 'Cookies & Brownies', 'Assorted cookies, brownies, and bars', 5, null],
  ['cat-006', 'Seasonal Specials', 'Limited-time seasonal offerings', 6, null],
  ['cat-007', "Valentine's Day", "Romantic cakes for Valentine's Day", 7, null],
  ['cat-008', "Mother's Day", "Special cakes for Mother's Day", 8, null],
  ['cat-009', "Father's Day", "Special cakes for Father's Day", 9, null],
  ['cat-010', 'Christmas', 'Festive cakes for Christmas', 10, null],
  ['cat-011', 'Halloween', 'Spooky cakes for Halloween', 11, null],
];

// Products reference categories by NAME (not ID) for robustness
// The seed will resolve category names to actual database IDs after ensuring categories exist
const products = [
  ['prod-010', 'Celebration Cakes', 'Classic Chocolate Cake', 'Rich chocolate cake topped with smooth chocolate ganache and chocolate shavings.', 650, '/cakes/classic-chocolate-cake.jpg', true, 'classic-chocolate-cake'],
  ['prod-011', 'Celebration Cakes', 'Vanilla Dream Cake', 'Soft vanilla cake covered with creamy vanilla buttercream.', 600, '/cakes/vanilla-dream-cake.jpg', false, 'vanilla-dream-cake'],
  ['prod-012', 'Celebration Cakes', 'Red Velvet Cake', 'Moist red velvet cake with smooth cream cheese frosting and red velvet crumbs.', 750, '/cakes/red-velvet-cake.jpg', false, 'red-velvet-cake'],
  ['prod-013', 'Celebration Cakes', 'Cookies & Cream Cake', 'Creamy vanilla cake with chocolate cookie crumbs, whipped frosting, and chocolate ganache.', 700, '/cakes/cookies-and-cream-cake.jpg', false, 'cookies-and-cream-cake'],
  ['prod-014', 'Celebration Cakes', 'Ube Bliss Cake', 'Soft ube-flavored cake covered with rich ube cream frosting and purple cake crumbs.', 700, '/cakes/ube-bliss-cake.jpg', false, 'ube-bliss-cake'],
  ['prod-016', 'Celebration Cakes', 'Mango Delight Cake', 'Fluffy mango cake topped with mango cream, fresh mango pieces, and toasted almond flakes.', 750, '/cakes/mango-delight-cake.jpg', false, 'mango-delight-cake'],
  ['prod-017', 'Celebration Cakes', 'Black Forest Cake', 'Chocolate cake layered with whipped cream and decorated with cherries and chocolate shavings.', 800, '/cakes/black-forest-cake.jpg', false, 'black-forest-cake'],
  ['prod-018', 'Celebration Cakes', 'Mocha Fudge Cake', 'Coffee-flavored cake covered with mocha buttercream, chocolate ganache, and chocolate toppings.', 700, '/cakes/mocha-fudge-cake.jpg', false, 'mocha-fudge-cake'],
  ['prod-019', 'Wedding Cakes', 'Classic White Wedding Cake', 'A traditional multi-tier white cake decorated with elegant white frosting and flowers. Perfect for a simple and classy wedding.', 5000, '/cakes/classic-white-wedding-cake.png', false, 'classic-white-wedding-cake'],
  ['prod-020', 'Wedding Cakes', 'Rustic Wedding Cake', 'A simple cake with natural-looking frosting and floral decorations. It is perfect for outdoor and garden weddings.', 3500, '/cakes/rustic-wedding-cake.png', false, 'rustic-wedding-cake'],
  ['prod-021', 'Wedding Cakes', 'Gold Luxury Wedding Cake', 'An elegant cake decorated with gold details and smooth frosting. It gives a luxurious appearance to the wedding celebration.', 5999, '/cakes/gold-luxury-wedding-cake.png', false, 'gold-luxury-wedding-cake'],
  ['prod-022', 'Wedding Cakes', 'Floral Wedding Cake', 'A beautiful cake decorated with edible flowers or fresh flowers in different colors. It adds a romantic design to the wedding.', 3500, '/cakes/floral-wedding-cake.png', false, 'floral-wedding-cake'],
  ['prod-023', 'Wedding Cakes', 'Minimalist Wedding Cake', 'A simple and clean-looking cake with smooth frosting and minimal decorations. Perfect for small and intimate weddings.', 3000, '/cakes/minimalist-wedding-cake.png', false, 'minimalist-wedding-cake'],
  ['prod-024', 'Wedding Cakes', 'White Buttercream Wedding Cake', 'A three-tier vanilla cake covered with smooth buttercream frosting and decorated with fresh white roses. It has a simple and elegant design.', 3500, '/cakes/white-buttercream-wedding-cake.png', false, 'white-buttercream-wedding-cake'],
  ['prod-025', 'Wedding Cakes', 'Pastel Pink Wedding Cake', 'A two-tier vanilla cake with light pink buttercream frosting and small flower decorations. It gives a soft and romantic look.', 2500, '/cakes/pastel-pink-wedding-cake.png', false, 'pastel-pink-wedding-cake'],
  ['prod-026', 'Wedding Cakes', 'Small Classic White Wedding Cake', 'A soft vanilla cake covered with smooth white buttercream frosting and decorated with simple white floral designs.', 600, '/cakes/small-classic-white-wedding-cake.png', false, 'small-classic-white-wedding-cake'],
  ['prod-027', 'Wedding Cakes', 'Champagne Wedding Cake', 'A round cake with champagne-colored buttercream, pearl decorations, and elegant details.', 650, '/cakes/champagne-wedding-cake.png', false, 'champagne-wedding-cake'],
  ['prod-028', 'Pastries', 'Butter Croissant', 'A flaky, golden-brown pastry made with buttery layers, baked until crisp on the outside and soft inside.', 40, '/cakes/butter-croissant.jpg', false, 'butter-croissant'],
  ['prod-029', 'Pastries', 'Chocolate Croissant', 'A buttery, flaky croissant filled with rich chocolate, offering a delicious combination of crisp pastry and sweet chocolate.', 60, '/cakes/chocolate-croissant.jpg', false, 'chocolate-croissant'],
  ['prod-030', 'Pastries', 'Cinnamon Roll', 'A soft, freshly baked roll filled with cinnamon sugar and topped with smooth cream cheese icing.', 30, '/cakes/cinnamon-roll.jpg', false, 'cinnamon-roll'],
  ['prod-031', 'Pastries', 'Blueberry Danish', 'A golden, flaky Danish pastry filled with creamy cheese and topped with sweet blueberry filling.', 50, '/cakes/blueberry-danish.jpg', false, 'blueberry-danish'],
  ['prod-032', 'Pastries', 'Chocolate Éclair', 'A light choux pastry filled with smooth chocolate cream and finished with a glossy chocolate topping.', 60, '/cakes/chocolate-eclair.jpg', false, 'chocolate-eclair'],
  ['prod-033', 'Pastries', 'Classic Cream Puff', 'A delicate, airy pastry filled with sweet vanilla cream and lightly dusted with powdered sugar.', 50, '/cakes/classic-cream-puff.jpg', false, 'classic-cream-puff'],
  ['prod-034', 'Cupcakes', 'Classic Vanilla Sprinkle Cupcake', 'Soft vanilla cupcake with fluffy white buttercream and a colorful sprinkle mix. Simple, sweet, and timeless.', 65, '/cakes/classic-vanilla-sprinkle-cupcake.png', false, 'classic-vanilla-sprinkle-cupcake'],
  ['prod-035', 'Cupcakes', 'Elegant Pink & Black Cupcake', 'Decadent chocolate cupcake with creamy vanilla buttercream, dotted with black and soft pink sugar pearls. Minimalist and chic.', 80, '/cakes/elegant-pink-black-cupcake.png', false, 'elegant-pink-black-cupcake'],
  ['prod-036', 'Cupcakes', 'Vanilla Funfetti Cupcake', 'Soft vanilla cupcake with fluffy white buttercream and a shower of rainbow sprinkles. Bright, cheerful, and delicious.', 70, '/cakes/vanilla-funfetti-cupcake.png', false, 'vanilla-funfetti-cupcake'],
  ['prod-037', 'Cupcakes', 'Sweetheart Cupcake', 'Chocolate cupcake with fluffy white buttercream, sparkling sugar pearls, and a plush red heart topper.', 85, '/cakes/sweetheart-cupcake.png', false, 'sweetheart-cupcake', ['/cakes/sweetheart-cupcake-alt.png']],
  ['prod-038', 'Cupcakes', 'Fresh Strawberry Cupcake', 'Light vanilla cupcake with strawberry-infused buttercream, topped with a fresh strawberry slice and a tiny edible flower. Naturally lovely.', 90, '/cakes/fresh-strawberry-cupcake.png', false, 'fresh-strawberry-cupcake'],
  ['prod-039', 'Cupcakes', 'Mocha Espresso Cupcake', 'Coffee-infused chocolate cupcake with silky caramel-mocha buttercream, crowned with a smooth chocolate coffee bean candy. For coffee lovers.', 85, '/cakes/mocha-espresso-cupcake.png', false, 'mocha-espresso-cupcake'],
  ['prod-040', 'Cookies & Brownies', 'Chocolate Crinkle Cookie', 'Soft, fudgy chocolate cookie dusted with powdered sugar. Light on the outside, chewy on the inside — a timeless classic.', 20, '/cakes/chocolate-crinkle-cookie.png', false, 'chocolate-crinkle-cookie'],
  ['prod-041', 'Cookies & Brownies', 'Classic Fudge Brownie', 'Dense, moist chocolate brownie with a glossy fudge glaze and chocolate chips on top. Pure chocolate satisfaction.', 30, '/cakes/classic-fudge-brownie.png', false, 'classic-fudge-brownie'],
  ['prod-042', 'Cookies & Brownies', 'Cookies & Cream Brownie', 'Fudgy chocolate brownie layered with Oreo cookie pieces and sweet cream filling. Rich, creamy, and crunchy in every bite.', 30, '/cakes/cookies-and-cream-brownie.png', false, 'cookies-and-cream-brownie'],
  ['prod-043', 'Cookies & Brownies', 'S\'mores Stuffed Cookie', 'Golden graham cookie packed with toasted marshmallow and melted chocolate.', 30, '/cakes/smores-stuffed-cookie.png', false, 'smores-stuffed-cookie'],
  ['prod-044', 'Cookies & Brownies', 'Classic Chocolate Chip Cookie', 'Buttery golden cookie loaded with melty chocolate chips. Soft, chewy, and simply delicious.', 30, '/cakes/classic-chocolate-chip-cookie.png', false, 'classic-chocolate-chip-cookie'],
  ['prod-045', 'Cookies & Brownies', 'Fudgy Chocolate Brownie', 'A rich and chewy chocolate brownie with a soft center, chocolate chunks, and a slightly crisp top.', 35, '/cakes/fudgy-chocolate-brownie.png', false, 'fudgy-chocolate-brownie'],
  ['prod-046', "Valentine's Day", 'Red Velvet Heart Cake', "A soft red velvet cake with cream cheese filling and smooth white frosting. Decorated with small red hearts for Valentine's Day.", 799, '/cakes/seasonal/valentine-red-velvet-heart.png', true, 'red-velvet-heart-cake'],
  ['prod-047', "Valentine's Day", 'Chocolate Strawberry Cake', 'A rich chocolate cake filled with chocolate cream and topped with fresh strawberries and chocolate ganache.', 750, '/cakes/seasonal/valentine-chocolate-strawberry.png', false, 'chocolate-strawberry-cake'],
  ['prod-048', "Valentine's Day", 'Pink Rose Buttercream Cake', 'A vanilla cake with creamy filling, covered with light pink buttercream and decorated with beautiful piped frosting roses.', 799, '/cakes/seasonal/valentine-pink-rose-buttercream.png', true, 'pink-rose-buttercream-cake'],
  ['prod-049', "Mother's Day", "Mother's Floral Cake", 'A soft vanilla cake with whipped cream filling, covered with white buttercream and decorated with pink frosting flowers.', 799, '/cakes/seasonal/mothers-floral.png', true, 'mothers-floral-cake'],
  ['prod-050', "Mother's Day", 'Mango Cream Cake', "A fluffy vanilla sponge cake filled with fresh mango slices and whipped cream. A sweet and fruity cake for Mother's Day.", 550, '/cakes/seasonal/mothers-mango-cream.png', false, 'mango-cream-cake'],
  ['prod-051', "Mother's Day", 'Lavender Celebration Cake', 'A soft vanilla cake with creamy filling, covered with lavender-colored buttercream and decorated with small white flowers.', 499, '/cakes/seasonal/mothers-lavender-celebration.png', false, 'lavender-celebration-cake'],
  ['prod-052', "Father's Day", "Father's Chocolate Drip Cake", 'A moist chocolate cake covered with chocolate buttercream, glossy chocolate ganache, and chocolate pieces on top.', 799, '/cakes/seasonal/fathers-chocolate-drip.png', true, 'fathers-chocolate-drip-cake'],
  ['prod-053', "Father's Day", 'Mocha Coffee Cake', 'A soft chocolate and coffee-flavored cake with mocha buttercream and chocolate decorations. Perfect for fathers who enjoy coffee.', 799, '/cakes/seasonal/fathers-mocha-coffee.png', false, 'mocha-coffee-cake'],
  ['prod-054', "Father's Day", 'Caramel Nut Cake', 'A soft vanilla cake filled with caramel cream and topped with caramel drizzle and roasted nuts.', 899, '/cakes/seasonal/fathers-caramel-nut.png', false, 'caramel-nut-cake'],
  ['prod-055', 'Christmas', 'Christmas Chocolate Cake', 'A rich chocolate cake covered with chocolate frosting and decorated with red and green Christmas-themed buttercream details.', 799, '/cakes/seasonal/christmas-chocolate.png', true, 'christmas-chocolate-cake'],
  ['prod-056', 'Christmas', 'Christmas Fruitcake', 'A traditional holiday cake filled with raisins, dried fruits, cherries, and nuts. It has a rich and sweet flavor.', 850, '/cakes/seasonal/christmas-fruitcake.png', false, 'christmas-fruitcake'],
  ['prod-057', 'Christmas', 'Snowy White Christmas Cake', 'A soft vanilla cake covered with white buttercream and decorated with edible snowflakes, red berries, and green leaves.', 799, '/cakes/seasonal/christmas-snowy-white.png', true, 'snowy-white-christmas-cake'],
  ['prod-058', 'Halloween', 'Halloween Spider Web Cake', 'A chocolate cake covered with orange buttercream frosting and decorated with black chocolate spider webs and small edible spiders. Perfect for Halloween parties.', 499, '/cakes/seasonal/halloween-spider-web.png', true, 'halloween-spider-web-cake'],
  ['prod-059', 'Halloween', 'Pumpkin Spice Cake', 'A soft pumpkin-flavored cake filled with cream cheese frosting and covered with orange buttercream. Decorated with small pumpkin designs.', 499, '/cakes/seasonal/halloween-pumpkin-spice.png', false, 'pumpkin-spice-cake'],
  ['prod-060', 'Halloween', 'Spooky Chocolate Cake', 'A rich chocolate cake covered with dark purple and black buttercream, chocolate ganache, and cute ghost decorations.', 499, '/cakes/seasonal/halloween-spooky-chocolate.png', false, 'spooky-chocolate-cake'],
];

async function seedDatabase() {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    console.log('🌱 Starting database seed...');

    // Seed categories with deterministic IDs
    const [categoryCount] = await connection.query('SELECT COUNT(*) AS count FROM cake_categories');
    if (Number(categoryCount[0].count) === 0) {
      for (const [id, name, description, sortOrder, imageUrl] of categories) {
        await connection.execute(
          'INSERT INTO cake_categories (category_id, category_name, description, sort_order, image_url) VALUES (?, ?, ?, ?, ?)',
          [id, name, description, sortOrder, imageUrl]
        );
      }
      console.log(`  ✓ Seeded ${categories.length} cake categories.`);
    } else {
      console.log('  ⏭ Categories already exist, skipping insertion.');
    }

    // Query categories from database to get actual category_id -> category_name mapping
    // This ensures we use the correct IDs even if database already had categories with different IDs
    const [dbCategories] = await connection.query(
      'SELECT category_id, category_name FROM cake_categories WHERE is_active = TRUE'
    );

    const categoryNameToId = new Map();
    for (const cat of dbCategories) {
      categoryNameToId.set(cat.category_name, cat.category_id);
    }

    // Validate that all product category names exist in the database
    const productCategoryNames = [...new Set(products.map(p => p[1]))];
    const missingCategories = productCategoryNames.filter(name => !categoryNameToId.has(name));

    if (missingCategories.length > 0) {
      throw new Error(`Products reference non-existent category names: ${missingCategories.join(', ')}. Available categories: ${[...categoryNameToId.keys()].join(', ')}`);
    }

    // Seed products using resolved category IDs from database
    const [productCount] = await connection.query('SELECT COUNT(*) AS count FROM cake_products');
    if (Number(productCount[0].count) === 0) {
      for (const [id, categoryName, name, description, price, imageReference, featured, slug, extraImages = []] of products) {
        const categoryId = categoryNameToId.get(categoryName);
        if (!categoryId) {
          throw new Error(`Category "${categoryName}" not found in database for product "${name}"`);
        }

        // Build images array with the main image reference
        const images = JSON.stringify([imageReference, ...extraImages]);

        await connection.execute(
          `INSERT INTO cake_products
            (product_id, category_id, product_name, description, price, availability_status, image_reference, images, featured, slug, meta_title, meta_description)
           VALUES (?, ?, ?, ?, ?, 'Available', ?, ?, ?, ?, ?, ?)`,
          [id, categoryId, name, description, price, imageReference, images, featured, slug, name, description]
        );
      }
      console.log(`  ✓ Seeded ${products.length} cake products.`);
    } else {
      console.log('  ⏭ Products already exist, skipping.');
    }

    await connection.commit();
    console.log('✅ Database seeding completed successfully!');

  } catch (error) {
    await connection.rollback();
    console.error('❌ Database seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    connection.release();
    await pool.end();
  }
}

seedDatabase();