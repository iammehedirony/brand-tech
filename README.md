# BrandTech E-Commerce Platform

BrandTech is a modern, high-performance, full-stack e-commerce web application built for tech products and gadgets. It features a rich, responsive customer storefront, a robust REST API backend, and a comprehensive administrative dashboard.

---

## 🚀 Key Features

### 🛍️ Customer Storefront & Commerce
- **Advanced Catalog & Taxonomy**: Hierarchical categories, brand filters, tag-based browsing, and detailed product specifications.
- **Interactive Product Discovery**: Flash sales with countdown timers, dynamic image galleries, real-time search, and product comparisons.
- **Seamless Shopping Experience**: Cart management, wishlist, saved builds, multi-step checkout workflow, order confirmation, and user order history.
- **Information & Policies**: Dedicated pages for About Us, Showrooms, Warranty Policy, Return Policy, and responsive mobile navigation.

### 🔐 Authentication & User Management
- Secure user registration and login with JWT and HTTP-only / cookie-ready architecture.
- Role-based access control (Customer / Admin).
- User profile management, saved delivery addresses, and password update functionality.

### 📊 Comprehensive Admin Dashboard
- **Catalog Management**: Full CRUD for products, categories, brands, tags, and flash sales.
- **Order Management**: Track customer orders, update statuses, and view purchase details.
- **User & Content Management**: Manage users, roles, CMS banners, and content models.
- **Database Tools**: Integrated Prisma Studio and seeding utilities.

---

## 🛠️ Tech Stack

### Frontend (`/client`)
- **Framework**: React 19 (`@vitejs/plugin-react`)
- **Build Tool**: Vite v8
- **Styling**: Tailwind CSS v4
- **State Management**: TanStack Query (Server State), Zustand (UI & Cart State)
- **Routing**: React Router v7
- **Animations**: Framer Motion

### Backend (`/server`)
- **Runtime**: Node.js (ES Modules)
- **Framework**: Express 5
- **ORM**: Prisma v7 (`@prisma/client`, `@prisma/adapter-pg`)
- **Database**: PostgreSQL 16
- **Validation**: Zod
- **Security & Utilities**: Helmet, Bcrypt, JsonWebToken, Multer, Cloudinary (Image Uploads), Nodemailer (Email Service)

### DevOps & Deployment (`/nginx`, `docker-compose.yml`)
- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: Nginx (configured for client/server proxying and SSL support)

---

## 📁 Project Structure

```text
brand-tech/
├── client/                 # React frontend application
│   ├── src/
│   │   ├── app/            # Router & root component
│   │   ├── components/     # UI components (catalog, admin, layout, home, etc.)
│   │   ├── hooks/          # TanStack queries & mutations
│   │   ├── lib/            # API client, services & formatters
│   │   ├── pages/          # Storefront and admin views
│   │   ├── store/          # Zustand stores
│   │   └── styles/         # Tailwind & custom CSS
│   └── Dockerfile
├── server/                 # Express backend API
│   ├── prisma/             # Database schema & migrations
│   ├── scripts/            # Database seeding & admin creation scripts
│   ├── src/
│   │   ├── config/         # Mailer, Cloudinary, Env configurations
│   │   ├── controllers/    # Request handlers
│   │   ├── middlewares/    # Auth, upload, and error handling
│   │   ├── routes/         # API route definitions
│   │   ├── services/       # Business logic layer
│   │   ├── utils/          # Helpers & validators
│   │   └── server.js       # App entry point
│   └── Dockerfile
├── nginx/                  # Nginx reverse proxy configuration
└── docker-compose.yml      # Multi-container orchestration
```

---

## ⚙️ Getting Started & Installation

### Prerequisites
- Node.js (v18+ recommended)
- PostgreSQL (or use Docker Compose)
- Docker & Docker Compose (optional for containerized deployment)

### 1. Clone the Repository
```bash
git clone https://github.com/your-username/brand-tech.git
cd brand-tech
```

### 2. Environment Setup
Create a `.env` file inside the `server/` directory based on your configuration:
```env
PORT=5000
DATABASE_URL="postgresql://postgres:password@localhost:5432/brandtech?schema=public"
JWT_SECRET=your_jwt_secret_key
CLIENT_ORIGIN=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Running Locally

#### Backend Setup
```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev
npm run seed:taxonomy
npm run admin:create
npm run dev
```

#### Frontend Setup
Open a new terminal window:
```bash
cd client
npm install
npm run dev
```
The frontend will be running at `http://localhost:5173` and the backend API at `http://localhost:5000`.

---

## 🐳 Docker Deployment

To run the entire stack (Database, Backend, Frontend, and Nginx) using Docker Compose:

```bash
docker-compose up --build -d
```

---

## 📜 Scripts Reference

### Server Scripts (`/server`)
- `npm run dev`: Start backend development server with hot-reloading (`node --watch`)
- `npm start`: Start backend production server
- `npm test`: Run backend unit/integration tests (`node --test`)
- `npm run prisma:generate`: Generate Prisma client
- `npm run prisma:studio`: Open Prisma Studio database UI
- `npm run seed:taxonomy`: Seed initial product categories and taxonomy
- `npm run admin:create`: Create an initial admin account

### Client Scripts (`/client`)
- `npm run dev`: Start Vite development server
- `npm run build`: Build production assets
- `npm run lint`: Run code linter (`oxlint`)
- `npm run preview`: Preview production build locally

---

## 📄 License
This project is proprietary and built for BrandTech.
