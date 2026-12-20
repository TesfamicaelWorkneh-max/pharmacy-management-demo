

# Pharmacy Management System

A full-stack pharmacy management platform designed to streamline pharmacy operations, including inventory management, purchasing, sales, supplier invoices, payments, and business reporting.

Built with modern web technologies and delivered as a real-world client project, the system focuses on operational efficiency, reliable inventory tracking, secure access control, and maintainable software architecture.

## Overview

Managing a pharmacy involves more than selling products. Accurate stock tracking, batch management, expiry monitoring, supplier coordination, financial records, and daily sales operations are essential to running an efficient business.

This system brings these workflows together in a centralized application, helping pharmacy staff manage daily operations while providing management with better visibility and control over inventory and business activities.

## Core Features

### Dashboard & Business Reporting
- Pharmacy operational overview
- Sales and inventory statistics
- Business performance insights
- Inventory valuation and monitoring
- Reporting for daily pharmacy operations

### Product Management
- Product registration and management
- Product categorization and subcategorization
- Brand management
- Medicine, cosmetic, and general product classification
- Product units and barcode support
- Base unit and packaging unit management

### Inventory & Stock Control
- Batch-based inventory management
- Stock receiving and purchasing workflows
- Stock adjustments and write-offs
- Quarantine management
- Batch-level selling price management
- Stock movement tracking
- Low-stock monitoring
- Medicine expiry tracking
- Expiry notification scheduling

### Supplier & Purchasing Management
- Supplier management
- Purchase request workflows
- Stock receiving with batch and expiry information
- Supplier invoice management
- Invoice and payment reconciliation
- Multiple supplier payment methods
- Purchase cost and additional expense tracking

### Sales & Checkout
- Sales order management
- Checkout and payment processing
- Inventory-aware sales operations
- Sales history and transaction tracking
- Product returns management

### Authentication & Access Control
- Secure authentication
- Role-based access control
- Protected application features
- Manager, Cashier, and Seller roles
- Role-specific operational workflows

### Notifications & Monitoring
- Inventory expiry notifications
- Stock monitoring
- Operational notification management

## Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend framework |
| React | UI development |
| JavaScript | Application programming |
| Tailwind CSS | Styling |
| TanStack Query | Server state management |
| Node.js | Backend runtime |
| Express.js | REST API |
| PostgreSQL | Relational database |
| Prisma ORM | Database access and data modeling |
| Zod | Request validation |
| JWT | Authentication |
| Cookie Parser | Cookie-based authentication support |
| ImageKit | Image storage and management |
| Neon | Managed PostgreSQL hosting |
| Vercel | Application deployment |

## Architecture

The application follows a feature-oriented frontend structure and a modular backend architecture.

### Frontend
- Feature-based code organization
- Reusable UI components
- API communication separated from UI components
- TanStack Query for data fetching and synchronization
- Structured feature modules for maintainability

### Backend
- RESTful API architecture
- Modular route organization
- Controllers for handling HTTP requests
- Services for business logic
- Repositories for database operations
- Zod-based request validation
- Centralized error handling
- Authentication and authorization middleware

### Database
- PostgreSQL relational database
- Prisma-based data access
- Transactional operations
- Batch-aware inventory modeling
- Supplier, purchasing, and financial record management
- Data consistency across operational workflows

## Engineering Highlights

- Designed and implemented a complete business application from the ground up
- Developed interconnected pharmacy workflows rather than isolated CRUD features
- Implemented role-based access control
- Built batch-level inventory and expiry tracking
- Designed stock receiving and supplier invoice reconciliation workflows
- Applied modular backend architecture and separation of concerns
- Integrated frontend, backend, database, and image management services
- Configured production deployment and environment-based application settings

## Development Setup

### Prerequisites
- Node.js
- npm
- PostgreSQL

### Clone the Repository

```bash
git clone https://github.com/TesfamicaelWorkneh-max/pharmacy-management-system.git
cd pharmacy-management-system
```

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file and configure the required environment variables:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_jwt_secret
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint
```

Generate the Prisma client:

```bash
npx prisma generate --config prisma7.config.ts
```

Start the development server:

```bash
npm run dev
```

### Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
npm install
```

Configure the API URL in the frontend `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

The frontend development server runs on `http://localhost:3000`.

> Environment variables, credentials, database backups, and private API keys must never be committed to version control.

## Project Status

**Completed and deployed for real-world client use.**

The application is actively supporting pharmacy operations and represents a production-oriented full-stack development project.

## Author

**Tesfamicael Workneh**

Full-Stack Developer

JavaScript · React · Next.js · Node.js · Express · PostgreSQL · Prisma

