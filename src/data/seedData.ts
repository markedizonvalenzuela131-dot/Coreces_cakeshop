// ============================================================================
// CorecesCake Bakery - Seed Data for Development/Testing
// ============================================================================

import type {
  CakeCategory,
  CakeProduct,
  CustomerProfile,
  Order,
  OrderItem,
  PickupSchedule,
  Promotion,
  InventoryItem,
} from '@/types';

// -----------------------------------------------------------------------------
// Categories
// -----------------------------------------------------------------------------

export const seedCategories: CakeCategory[] = [
  {
    categoryId: 'cat-1',
    categoryName: 'Chocolate Cakes',
    description: 'Rich and decadent chocolate cakes for true chocolate lovers',
    sortOrder: 1,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    categoryId: 'cat-2',
    categoryName: 'Specialty Cakes',
    description: 'Unique and premium cakes with special flavors and designs',
    sortOrder: 2,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    categoryId: 'cat-3',
    categoryName: 'Filipino Favorites',
    description: 'Traditional Filipino cakes and desserts',
    sortOrder: 3,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    categoryId: 'cat-4',
    categoryName: 'Seasonal',
    description: 'Limited-time seasonal cakes and holiday specials',
    sortOrder: 4,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    categoryId: 'cat-5',
    categoryName: 'Mini Cakes',
    description: 'Personal-sized cakes perfect for individual treats',
    sortOrder: 5,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
];

// -----------------------------------------------------------------------------
// Products
// -----------------------------------------------------------------------------

export const seedProducts: CakeProduct[] = [
  {
    productId: 'prod-1',
    categoryId: 'cat-1',
    productName: 'Classic Chocolate Cake',
    description: 'Rich dark chocolate cake with velvety chocolate ganache frosting, layered with chocolate mousse',
    price: 150000, // 1,500 PHP in cents
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[0],
  },
  {
    productId: 'prod-2',
    categoryId: 'cat-2',
    productName: 'Red Velvet Cake',
    description: 'Classic red velvet cake with cream cheese frosting, topped with white chocolate shavings',
    price: 180000,
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[1],
  },
  {
    productId: 'prod-3',
    categoryId: 'cat-3',
    productName: 'Ube Cheesecake',
    description: 'Creamy ube (purple yam) cheesecake with graham cracker crust, topped with ube halaya',
    price: 200000,
    availabilityStatus: 'Limited',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[2],
  },
  {
    productId: 'prod-4',
    categoryId: 'cat-3',
    productName: 'Mango Float Cake',
    description: 'Layers of graham crackers, whipped cream, and fresh Philippine mangoes',
    price: 120000,
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[2],
  },
  {
    productId: 'prod-5',
    categoryId: 'cat-1',
    productName: 'Black Forest Cake',
    description: 'Chocolate sponge cake layered with cherries, whipped cream, and chocolate shavings',
    price: 170000,
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[0],
  },
  {
    productId: 'prod-6',
    categoryId: 'cat-4',
    productName: 'Christmas Fruit Cake',
    description: 'Traditional fruit cake soaked in rum with dried fruits and nuts, topped with marzipan',
    price: 250000,
    availabilityStatus: 'Out of Stock',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-11-01T00:00:00Z',
    lastUpdated: '2024-11-01T00:00:00Z',
    category: seedCategories[3],
  },
  {
    productId: 'prod-7',
    categoryId: 'cat-5',
    productName: 'Mini Chocolate Lava Cake',
    description: 'Individual molten chocolate cake with gooey center, served with vanilla ice cream',
    price: 80000,
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[4],
  },
  {
    productId: 'prod-8',
    categoryId: 'cat-2',
    productName: 'Matcha Green Tea Cake',
    description: 'Light and fluffy matcha sponge cake with white chocolate matcha frosting',
    price: 160000,
    availabilityStatus: 'Limited',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[1],
  },
  {
    productId: 'prod-9',
    categoryId: 'cat-1',
    productName: 'Triple Chocolate Mousse Cake',
    description: 'Three layers of dark, milk, and white chocolate mousse on a chocolate cookie base',
    price: 220000,
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[0],
  },
  {
    productId: 'prod-10',
    categoryId: 'cat-3',
    productName: 'Sans Rival',
    description: 'Classic Filipino meringue cake layered with buttercream and cashews',
    price: 140000,
    availabilityStatus: 'Available',
    imageReference: '/placeholder-cake.svg',
    dateAdded: '2024-01-01T00:00:00Z',
    lastUpdated: '2024-01-01T00:00:00Z',
    category: seedCategories[2],
  },
];

// -----------------------------------------------------------------------------
// Customers
// -----------------------------------------------------------------------------

export const seedCustomers: CustomerProfile[] = [
  {
    customerId: 'cust-1',
    firstName: 'Maria',
    lastName: 'Santos',
    email: 'maria.santos@email.com',
    contactNumber: '+63 917 123 4567',
    address: '123 Rizal Street, Makati City, Metro Manila',
    username: 'mariasantos',
    registrationDate: '2023-06-15T00:00:00Z',
    accountStatus: 'Active',
  },
  {
    customerId: 'cust-2',
    firstName: 'Juan',
    lastName: 'Dela Cruz',
    email: 'juan.delacruz@email.com',
    contactNumber: '+63 918 234 5678',
    address: '456 Bonifacio Avenue, Quezon City, Metro Manila',
    username: 'juandelacruz',
    registrationDate: '2023-08-22T00:00:00Z',
    accountStatus: 'Active',
  },
  {
    customerId: 'cust-3',
    firstName: 'Ana',
    lastName: 'Reyes',
    email: 'ana.reyes@email.com',
    contactNumber: '+63 919 345 6789',
    address: '789 Aguinaldo Highway, Tagaytay City, Cavite',
    username: 'anareyes',
    registrationDate: '2023-11-10T00:00:00Z',
    accountStatus: 'Active',
  },
];

// -----------------------------------------------------------------------------
// Pickup Schedules
// -----------------------------------------------------------------------------

export const seedPickupSchedules: PickupSchedule[] = [
  {
    pickupScheduleId: 'ps-1',
    preferredDate: '2024-01-20',
    preferredTime: '10:00-11:00',
    availabilityFlag: true,
    notes: 'Birthday cake for daughter',
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
  },
  {
    pickupScheduleId: 'ps-2',
    preferredDate: '2024-01-21',
    preferredTime: '14:00-15:00',
    availabilityFlag: true,
    notes: '',
    createdAt: '2024-01-16T09:00:00Z',
    updatedAt: '2024-01-16T09:00:00Z',
  },
  {
    pickupScheduleId: 'ps-3',
    preferredDate: '2024-01-22',
    preferredTime: '16:00-17:00',
    availabilityFlag: false,
    notes: 'Fully booked',
    createdAt: '2024-01-16T14:00:00Z',
    updatedAt: '2024-01-16T14:00:00Z',
  },
];

// -----------------------------------------------------------------------------
// Orders
// -----------------------------------------------------------------------------

export const seedOrders: Order[] = [
  {
    orderId: 'ord-1',
    customerId: 'cust-1',
    pickupScheduleId: 'ps-1',
    orderStatusId: '4',
    orderDate: '2024-01-15T10:30:00Z',
    totalAmount: 330000,
    remarks: 'Birthday cake for daughter, please write "Happy 10th Birthday!"',
    customer: seedCustomers[0],
    pickupSchedule: seedPickupSchedules[0],
    orderStatus: {
      orderStatusId: '4',
      statusName: 'Ready for Pickup',
      statusDescription: 'Order ready for customer pickup',
      sortOrder: 4,
    },
    items: [
      {
        orderItemId: 'oi-1',
        orderId: 'ord-1',
        productId: 'prod-1',
        quantity: 1,
        unitPriceAtOrder: 150000,
        lineTotal: 150000,
        product: seedProducts[0],
      },
      {
        orderItemId: 'oi-2',
        orderId: 'ord-1',
        productId: 'prod-7',
        quantity: 2,
        unitPriceAtOrder: 80000,
        lineTotal: 160000,
        product: seedProducts[6],
      },
    ],
  },
  {
    orderId: 'ord-2',
    customerId: 'cust-2',
    pickupScheduleId: 'ps-2',
    orderStatusId: '3',
    orderDate: '2024-01-16T09:15:00Z',
    totalAmount: 200000,
    remarks: 'Anniversary cake',
    customer: seedCustomers[1],
    pickupSchedule: seedPickupSchedules[1],
    orderStatus: {
      orderStatusId: '3',
      statusName: 'Preparing',
      statusDescription: 'Cake is being prepared',
      sortOrder: 3,
    },
    items: [
      {
        orderItemId: 'oi-3',
        orderId: 'ord-2',
        productId: 'prod-3',
        quantity: 1,
        unitPriceAtOrder: 200000,
        lineTotal: 200000,
        product: seedProducts[2],
      },
    ],
  },
  {
    orderId: 'ord-3',
    customerId: 'cust-3',
    pickupScheduleId: 'ps-1',
    orderStatusId: '5',
    orderDate: '2024-01-10T14:00:00Z',
    totalAmount: 320000,
    remarks: '',
    customer: seedCustomers[2],
    pickupSchedule: seedPickupSchedules[0],
    orderStatus: {
      orderStatusId: '5',
      statusName: 'Completed',
      statusDescription: 'Order picked up and completed',
      sortOrder: 5,
    },
    items: [
      {
        orderItemId: 'oi-4',
        orderId: 'ord-3',
        productId: 'prod-2',
        quantity: 1,
        unitPriceAtOrder: 180000,
        lineTotal: 180000,
        product: seedProducts[1],
      },
      {
        orderItemId: 'oi-5',
        orderId: 'ord-3',
        productId: 'prod-4',
        quantity: 1,
        unitPriceAtOrder: 120000,
        lineTotal: 120000,
        product: seedProducts[3],
      },
    ],
  },
];

// -----------------------------------------------------------------------------
// Promotions
// -----------------------------------------------------------------------------

export const seedPromotions: Promotion[] = [
  {
    promotionId: 'promo-1',
    code: 'WELCOME10',
    name: 'Welcome Discount',
    description: '10% off for new customers on their first order',
    type: 'percentage',
    value: 10,
    minOrderAmount: 50000,
    maxDiscountAmount: 20000,
    usageLimit: 1000,
    usageCount: 245,
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-12-31T23:59:59Z',
    status: 'active',
    customerSegments: ['new'],
    isStackable: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    promotionId: 'promo-2',
    code: 'FREEPICKUP',
    name: 'Free Pickup',
    description: 'Free pickup on orders over 1,000 PHP',
    type: 'free_pickup',
    value: 0,
    minOrderAmount: 100000,
    usageLimit: 500,
    usageCount: 123,
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-06-30T23:59:59Z',
    status: 'active',
    customerSegments: ['all'],
    isStackable: true,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  {
    promotionId: 'promo-3',
    code: 'CHOCOLATE20',
    name: 'Chocolate Lovers',
    description: '20% off all chocolate cakes',
    type: 'percentage',
    value: 20,
    minOrderAmount: 0,
    maxDiscountAmount: 50000,
    usageLimit: 200,
    usageCount: 67,
    startDate: '2024-02-01T00:00:00Z',
    endDate: '2024-02-29T23:59:59Z',
    status: 'expired',
    applicableCategories: ['cat-1'],
    customerSegments: ['all'],
    isStackable: false,
    createdAt: '2024-01-15T00:00:00Z',
    updatedAt: '2024-01-15T00:00:00Z',
  },
  {
    promotionId: 'promo-4',
    code: 'BUNDLE5',
    name: 'Bundle Deal',
    description: 'Buy 5 mini cakes, get 1 free',
    type: 'bundle',
    value: 1,
    minOrderAmount: 0,
    usageLimit: 100,
    usageCount: 34,
    startDate: '2024-01-01T00:00:00Z',
    endDate: '2024-12-31T23:59:59Z',
    status: 'active',
    applicableProducts: ['prod-7'],
    customerSegments: ['all'],
    isStackable: false,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
];

// -----------------------------------------------------------------------------
// Inventory
// -----------------------------------------------------------------------------

export const seedInventory: InventoryItem[] = [
  {
    inventoryId: 'inv-1',
    productId: 'prod-1',
    productName: 'Classic Chocolate Cake',
    categoryName: 'Chocolate Cakes',
    currentStock: 25,
    reservedStock: 3,
    availableStock: 22,
    reorderLevel: 10,
    maxStockLevel: 50,
    unitCost: 75000,
    lastRestocked: '2024-01-15T10:00:00Z',
    status: 'in_stock',
  },
  {
    inventoryId: 'inv-2',
    productId: 'prod-2',
    productName: 'Red Velvet Cake',
    categoryName: 'Specialty Cakes',
    currentStock: 15,
    reservedStock: 2,
    availableStock: 13,
    reorderLevel: 8,
    maxStockLevel: 30,
    unitCost: 90000,
    lastRestocked: '2024-01-10T10:00:00Z',
    status: 'in_stock',
  },
  {
    inventoryId: 'inv-3',
    productId: 'prod-3',
    productName: 'Ube Cheesecake',
    categoryName: 'Filipino Favorites',
    currentStock: 5,
    reservedStock: 1,
    availableStock: 4,
    reorderLevel: 8,
    maxStockLevel: 20,
    unitCost: 100000,
    lastRestocked: '2024-01-05T10:00:00Z',
    status: 'low_stock',
  },
  {
    inventoryId: 'inv-4',
    productId: 'prod-6',
    productName: 'Christmas Fruit Cake',
    categoryName: 'Seasonal',
    currentStock: 0,
    reservedStock: 0,
    availableStock: 0,
    reorderLevel: 5,
    maxStockLevel: 15,
    unitCost: 125000,
    lastRestocked: '2023-12-01T10:00:00Z',
    status: 'out_of_stock',
  },
];

// -----------------------------------------------------------------------------
// All Seed Data Export
// -----------------------------------------------------------------------------

export const seedData = {
  categories: seedCategories,
  products: seedProducts,
  customers: seedCustomers,
  pickupSchedules: seedPickupSchedules,
  orders: seedOrders,
  promotions: seedPromotions,
  inventory: seedInventory,
} as const;

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

export function getSeedData<T>(key: keyof typeof seedData): T[] {
  return seedData[key] as unknown as T[];
}

export function resetSeedData(): typeof seedData {
  return {
    categories: [...seedCategories],
    products: [...seedProducts],
    customers: [...seedCustomers],
    pickupSchedules: [...seedPickupSchedules],
    orders: [...seedOrders],
    promotions: [...seedPromotions],
    inventory: [...seedInventory],
  };
}