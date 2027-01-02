

# Pharmacy Management System

A full-stack pharmacy management platform designed to streamline pharmacy operations, including inventory management, purchasing, stock receiving, sales, supplier invoices, expense tracking, financial reporting, and business performance analysis.

Built with modern web technologies and delivered as a real-world client project, the system focuses on operational efficiency, reliable inventory tracking, financial accuracy, secure access control, and maintainable software architecture.

## Overview

Managing a pharmacy involves more than selling products. Accurate stock tracking, batch management, expiry monitoring, supplier coordination, purchasing, expense management, and financial reporting are essential to running an efficient pharmacy.

This system brings these workflows together in a centralized application, enabling pharmacy staff to manage daily operations while providing management with better visibility and control over inventory, purchasing, expenses, sales, and profitability.

## Core Features

### Dashboard & Business Intelligence
- Pharmacy operational dashboard
- Sales and inventory statistics
- Business performance insights
- Inventory valuation overview
- Low-stock and expiry monitoring
- Financial summaries and business performance indicators
- Operational reporting for management

### Product Management
- Product registration and management
- Product categorization and subcategorization
- Brand management
- Medicine, cosmetic, and general product classification
- Product units and barcode support
- Base unit and packaging unit management
- Product-specific selling price configuration

### Inventory & Stock Control
- Batch-based inventory management
- Stock receiving and purchasing workflows
- Stock adjustments with draft and posting workflows
- Stock write-offs and loss tracking
- Quarantine and recalled stock management
- Batch-level selling price management
- Stock movement tracking
- Low-stock monitoring
- Medicine expiry tracking
- Expiry notification scheduling
- Inventory valuation across different stock conditions
- FEFO-based inventory handling

### Bulk Stock Receiving & Document Import
- Bulk stock receiving from uploaded Excel and PDF documents
- Document parsing and structured data extraction
- Supplier name and invoice reference extraction
- Automatic supplier matching
- Supplier invoice matching and selection
- Manual supplier and invoice selection
- Product matching and mapping during import
- Multi-item receiving previews and validation
- Batch numbers, expiry dates, quantities, and purchase prices
- Purchase and selling price configuration during receiving
- Draft receipt creation and delivery detail updates
- Retry support for failed delivery-detail updates

### Supplier & Purchasing Management
- Supplier management
- Purchase request workflows
- Stock receiving with batch and expiry information
- Supplier invoice management
- Multiple stock receipts linked to supplier invoices
- Invoice status management
- Invoice and payment reconciliation
- Partial supplier payments
- Payment history tracking
- Support for CASH, CBE, TELEBIRR, and BANK_TRANSFER payment methods
- Purchase cost and additional charge tracking

### Sales & Checkout
- Sales order management
- Checkout and payment processing
- Inventory-aware sales operations
- Sales history and transaction tracking
- Product returns management
- Return handling with restocking, quarantine, and write-off options
- Sales and transaction reporting

### Expense Management
- Expense category management
- Operating expense recording
- Draft, posted, and voided expense workflows
- Expense creation and editing
- Payment method tracking
- Expense categorization
- Expense history and financial tracking
- Integration of posted operating expenses into business profitability calculations

### Reports & Financial Analysis
- Centralized Report and Export Center
- Sales reports
- Profit and loss reporting
- Gross profit and net profit calculations
- Operating expense analysis
- Profit trend analysis
- Product profitability reports
- Category profitability reports
- Inventory valuation reports
- Low-stock reports
- Expiry reports
- Inventory loss reports
- Returns reporting
- Business performance comparisons
- Date-based and period-based report filtering
- Paginated report data retrieval
- PDF and Excel report exports

**Financial reporting:** Net profit is calculated by subtracting posted operating expenses from adjusted gross profit, providing management with a clearer view of business performance.

### Authentication & Access Control
- Secure authentication
- Role-based access control
- Protected application features
- Manager, Cashier, and Seller roles
- Role-specific operational workflows
- Employee account management
- Employee activation and deactivation
- Session and access management

### Notifications & Monitoring
- Inventory expiry notifications
- Low-stock notifications
- Operational monitoring
- Stock and inventory alerts
- Notification management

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
- Centralized UI components and shared utilities

### Backend
- RESTful API architecture
- Modular route organization
- Controllers for handling HTTP requests
- Services for business logic
- Repositories for database operations
- Zod-based request validation
- Centralized error handling
- Authentication and authorization middleware
- Transaction-based business operations

### Database
- PostgreSQL relational database
- Prisma-based data access
- Transactional operations
- Batch-aware inventory modeling
- Supplier, purchasing, and financial record management
- Relational data integrity
- Accurate financial calculations and decimal handling

## Engineering Highlights

- Designed and implemented a complete business application from the ground up.
- Developed interconnected pharmacy workflows rather than isolated CRUD features.
- Implemented role-based access control and employee management.
- Built batch-level inventory and expiry tracking.
- Designed stock receiving and supplier invoice reconciliation workflows.
- Implemented bulk receiving through Excel and PDF document imports.
- Developed expense tracking and integrated operating expenses into net profit calculations.
- Built a centralized reporting system with financial and inventory analysis.
- Implemented PDF and Excel report export workflows.
- Applied modular backend architecture and separation of concerns.
- Used database transactions to maintain consistency across complex business operations.
- Integrated frontend, backend, database, and image management services.
- Configured production deployment and environment-based application settings.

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

Start the backend development server:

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

Start the frontend development server:

```bash
npm run dev
```

The frontend development server runs at:

`http://localhost:3000`

**Security Notice:** Environment variables, credentials, database backups, private API keys, and client data must never be committed to version control.

## Project Status

**Completed and deployed for real-world client use.**

The application is actively supporting pharmacy operations and represents a production-oriented full-stack development project covering inventory management, purchasing, stock receiving, sales, expense tracking, and business reporting.

## Author

**Tesfamicael Workneh**

Full-Stack Developer

JavaScript · React · Next.js · Node.js · Express.js · PostgreSQL · Prisma
