import 'dotenv/config';
import { pool } from './db.js';

const categories = [
  ['cat-001', 'Celebration Cakes', 'Birthdays, anniversaries & special occasions', 1, null],
  ['cat-002', 'Wedding Cakes', 'Elegant multi-tiered masterpieces', 2, null],
  ['cat-003', 'Cupcakes', 'Perfect individual treats', 3, null],
  ['cat-004', 'Pastries', 'Fresh baked daily', 4, null],
  ['cat-005', 'Cookies & Brownies', 'Assorted cookies, brownies, and bars', 5, null],
  ['cat-006', 'Seasonal Specials', 'Limited-time seasonal offerings', 6, null],
];

// Products reference categories by NAME (not ID) for robustness
// The seed will resolve category names to actual database IDs after ensuring categories exist
const products = [
  ['prod-001', 'Celebration Cakes', 'Classic Chocolate Fudge', 'Rich dark chocolate cake with velvety fudge frosting, layered with chocolate ganache and topped with chocolate curls.', 3500, '/cakes/chocolate-fudge.jpg', true, 'classic-chocolate-fudge'],
  ['prod-002', 'Celebration Cakes', 'Red Velvet Dream', 'Classic red velvet with cream cheese frosting, delicate layers of velvet sponge.', 3200, '/placeholder-cake.svg', true, 'red-velvet-dream'],
  ['prod-003', 'Wedding Cakes', 'Rustic Naked Cake (Wedding)', 'Three-tier naked cake with fresh berries and flowers. Perfect for rustic weddings.', 4800, '/placeholder-cake.svg', true, 'rustic-naked-wedding'],
  ['prod-004', 'Celebration Cakes', 'Strawberry Shortcake', 'Light vanilla sponge layered with fresh strawberries and whipped cream.', 2800, '/cakes/strawberry-shortcake.jpg', false, 'strawberry-shortcake'],
  ['prod-005', 'Celebration Cakes', 'Ube Cheesecake', 'Creamy ube cheesecake with graham cracker crust and ube glaze.', 3800, '/placeholder-cake.svg', true, 'ube-cheesecake'],
  ['prod-006', 'Wedding Cakes', 'Elegant White Wedding', 'Three-tier fondant wedding cake with intricate piping and sugar flowers.', 5000, '/cakes/white-wedding.jpg', false, 'elegant-white-wedding'],
  ['prod-007', 'Cupcakes', 'Chocolate Cupcake Box (6)', 'Six rich chocolate cupcakes with buttercream frosting and sprinkles.', 1500, '/cakes/fresh-muffins.jpg', false, 'chocolate-cupcake-box-6'],
  ['prod-008', 'Cookies & Brownies', 'Fudge Brownies (6)', 'Six dense, fudgy brownies with chocolate chips and walnuts.', 1200, '/placeholder-cake.svg', false, 'fudge-brownies-6'],
  ['prod-009', 'Cookies & Brownies', 'Chocolate Chip Cookies (6)', 'Six classic chocolate chip cookies, crispy edges with chewy centers.', 1000, '/placeholder-cake.svg', false, 'chocolate-chip-cookies-6'],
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
      for (const [id, categoryName, name, description, price, imageReference, featured, slug] of products) {
        const categoryId = categoryNameToId.get(categoryName);
        if (!categoryId) {
          throw new Error(`Category "${categoryName}" not found in database for product "${name}"`);
        }

        // Build images array with the main image reference
        const images = JSON.stringify([imageReference]);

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