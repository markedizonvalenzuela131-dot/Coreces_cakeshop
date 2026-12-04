# CorecesCake - Cake Ordering System

A modern, full-featured cake ordering system built with React 18, TypeScript, Tailwind CSS, and ShadCN-inspired components.

## 🚀 Tech Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5
- **Styling**: Tailwind CSS 3 with custom design system
- **State Management**: Zustand with persistence
- **Routing**: React Router DOM 6
- **Forms**: React Hook Form + Zod validation
- **Charts**: Recharts with custom theming
- **Icons**: Lucide React
- **Notifications**: Sonner (toast)
- **Date Handling**: date-fns

## 📁 Project Structure

```
src/
├── components/
│   ├── ui/              # Reusable UI components (Button, Input, Card, Modal, Table, etc.)
│   ├── forms/           # Form components with React Hook Form integration
│   ├── layout/          # Layout components (Header, Footer, AdminLayout)
│   └── charts/          # Chart components (Line, Bar, Pie, Sparkline)
├── context/
│   ├── AuthContext.tsx  # Authentication state
│   ├── CartContext.tsx  # Shopping cart state
│   ├── NotificationContext.tsx # Toast & in-app notifications
│   └── UIContext.tsx    # Global UI state (modals, drawers, theme)
├── pages/
│   ├── customer/        # Customer-facing pages
│   │   ├── Home.tsx
│   │   ├── Catalog.tsx
│   │   ├── ProductDetail.tsx
│   │   ├── Cart.tsx
│   │   ├── Checkout.tsx
│   │   ├── OrderSuccess.tsx
│   │   ├── Orders.tsx
│   │   ├── OrderDetail.tsx
│   │   └── Profile.tsx
│   ├── admin/           # Admin dashboard pages
│   │   ├── Dashboard.tsx
│   │   ├── Products.tsx
│   │   ├── ProductForm.tsx
│   │   ├── Orders.tsx
│   │   ├── Categories.tsx
│   │   ├── PickupSchedule.tsx
│   │   └── Analytics.tsx
│   └── auth/            # Authentication pages
│       ├── Login.tsx
│       └── Register.tsx
├── hooks/               # Custom React hooks
├── types/               # TypeScript type definitions
├── utils/               # Utility functions & constants
├── database/
│   ├── adapters/        # Database adapter interface & implementations
│   └── schemas/         # Database schemas & migrations
└── styles/              # Global styles & Tailwind imports
```

## 🎨 Design System

### Color Palette
- **Primary**: Warm coral/orange (`#EC7A4E`) - CTAs, highlights
- **Secondary**: Sage green (`#4D854D`) - Success, secondary actions
- **Accent**: Rose pink (`#FF4A6F`) - Promotions, accents
- **Neutral**: Cream/warm grays for backgrounds
- **Dark Mode**: Fully supported with tailored palette

### Typography
- **Display**: Playfair Display (elegant serif for headlines)
- **Body**: DM Sans (clean, readable sans-serif)
- **Mono**: JetBrains Mono (code, prices)

### Spacing & Layout
- Consistent 4px base unit
- Responsive breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Container max-width: 80rem (1280px)

## ✨ Features

### Customer Features
- 🏠 **Home Page**: Hero, features, categories, featured products, testimonials, newsletter
- 🛍️ **Product Catalog**: Search, filter by category/availability, sort, grid/list view, pagination
- 🎂 **Product Detail**: Image gallery, specs, reviews, add to cart, quantity selector
- 🛒 **Shopping Cart**: Persistent cart, quantity updates, promo codes, order summary
- 💳 **Checkout**: Multi-step (Contact → Pickup → Address → Review), form validation
- ✅ **Order Success**: Confirmation, details, pickup info, share, reorder
- 📦 **My Orders**: Order history, filtering, status tracking, detail view
- 👤 **Profile**: Personal info, password change, notifications, saved addresses

### Admin Features
- 📊 **Dashboard**: Revenue stats, recent orders, top products, low stock alerts, pending pickups
- 🎂 **Products Management**: CRUD, search/filter, grid/table view, image upload preview
- 📝 **Product Form**: Create/edit with validation, image upload, SEO fields, live preview
- 📋 **Orders Management**: Table with sorting/filtering, status updates, detail modal
- 🏷️ **Categories**: CRUD, drag-to-reorder, product counts
- 📅 **Pickup Schedule**: Calendar & list views, bulk create, capacity tracking
- 📈 **Analytics**: Revenue trends, orders by status, category breakdown, top products, weekly comparison

### Technical Features
- 🔐 **Authentication**: Login/register with demo credentials, role-based routing
- 🛒 **Persistent Cart**: Zustand + localStorage persistence
- 🔔 **Notifications**: Toast system (Sonner) + in-app notification center
- 🌙 **Dark Mode**: System-aware with manual toggle, persisted preference
- ♿ **Accessibility**: ARIA labels, keyboard navigation, focus management, color contrast
- 📱 **Responsive**: Mobile-first, works on all screen sizes
- 🎭 **Animations**: Smooth transitions, reduced motion support
- 📦 **Code Splitting**: Lazy-loaded pages with Suspense boundaries

## Local MySQL Setup

The React app connects to MySQL through the Node API in `server/`. Do not put
MySQL credentials in Vite variables or browser code.

1. Start the MySQL 8 service and open MySQL Workbench.
2. In a Workbench SQL tab, create the local database and a database-scoped API
   user. Replace the sample password before running this:

   ```sql
   CREATE DATABASE corecescake
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;

   CREATE USER 'corecescake_app'@'localhost'
     IDENTIFIED BY 'replace-with-a-strong-local-password';

   GRANT SELECT, INSERT, UPDATE, DELETE ON corecescake.*
     TO 'corecescake_app'@'localhost';

   CREATE USER 'corecescake_migrator'@'localhost'
     IDENTIFIED BY 'replace-with-a-different-strong-password';

   GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
     ON corecescake.* TO 'corecescake_migrator'@'localhost';
   FLUSH PRIVILEGES;
   ```

3. Copy `server/.env.example` to `server/.env`. Set the database password and
   use `DB_NAME=corecescake`. Use the app account for API runtime; temporarily
   use the migrator account in `DB_USER` when running migrations. Set a random
   `JWT_SECRET` of at least 32 characters. To add an admin, also set
   `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 12 characters),
   and `ADMIN_NAME`. Keep `server/.env` private; it is ignored by Git.
4. Copy `.env.example` to `.env.local` in the project root.
5. From the project root, run:

   ```powershell
   npm.cmd install --prefix server
   npm.cmd run db:migrate
   npm.cmd run db:seed
   npm.cmd run db:create-admin
   ```

   `db:create-admin` is needed only once, after setting the `ADMIN_*` values.
6. Open two terminals in the project root. Run `npm.cmd run api` in one and
   `npm.cmd run dev` in the other. Check `http://localhost:3000/api/health` for
   `{ "database": "connected" }`.

The API persists accounts, products, categories, orders, custom cake requests,
and admin collections in MySQL. Customer cart and favorites are scoped to the
signed-in account. Payment processing remains simulated. This API is a local
development baseline and needs production hardening before public deployment.
The API uses the normalized relational tables from migrations 002-004 for
orders, payments, pickup schedules, inventory, promotions, and custom cake
requests. Legacy JSON records are retained for rollback and audit. Before
switching an existing database to this API build, take a verified backup,
apply the migrations, review the backfill dry run, and resolve any reported
data conflicts:

```powershell
npm.cmd run db:backfill
```

See [server/DATABASE.md](./server/DATABASE.md) for table details, migration
steps, and backup/restore guidance. Apply the backfill only after its dry run
is clean and the backup has been verified. Browser-local saved addresses are
imported when each customer next opens their profile.

## 🛠️ Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

On Windows PowerShell, use `npm.cmd` instead of `npm` if PowerShell reports that
`npm.ps1` cannot be loaded because script execution is disabled:

```bash
# Install dependencies
npm.cmd install

# Start development server
npm.cmd run dev

# Build for production
npm.cmd run build

# Preview production build
npm.cmd run preview

# Lint
npm.cmd run lint
```

Checkout, custom cake requests, and customer order pages require a signed-in
customer account. Guests can browse and add items to the cart; signing in or
registering returns them to the action they requested. Local API authentication
uses database-backed accounts and should still be hardened before deployment.

## 📦 Key Dependencies

| Package | Purpose |
|---------|---------|
| react, react-dom | Core React |
| react-router-dom | Routing |
| zustand | State management |
| react-hook-form | Form handling |
| @hookform/resolvers/zod | Zod validation |
| tailwindcss | Styling |
| recharts | Charts |
| lucide-react | Icons |
| sonner | Toast notifications |
| date-fns | Date formatting |
| clsx, tailwind-merge | Class utilities |

## 🎯 Customization

### Adding New Pages
1. Create page component in `src/pages/customer/` or `src/pages/admin/`
2. Add route in `src/App.tsx`
3. Export from respective index.ts

### Extending Database
The active database schema and migrations belong to the Node API in `server/`.
Add a new numbered SQL migration under `server/migrations/`, update the
backend API/repository, and add tests before applying it to a database. Do not
add MySQL credentials or direct connections to React code. The old
`src/database/` adapter/schema files are legacy templates, not the live schema.

### Theming
Modify `tailwind.config.js`:
- Colors: `theme.extend.colors`
- Fonts: `theme.extend.fontFamily`
- Spacing: `theme.extend.spacing`
- Breakpoints: `theme.screens`

## 📝 License

MIT License - Feel free to use for your bakery business!

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Commit changes
4. Push to branch
5. Open Pull Request

---

Built with ❤️ for CorecesCake Bakery