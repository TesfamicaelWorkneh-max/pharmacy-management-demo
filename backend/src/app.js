
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { prisma } from "./config/database.js";
import globalErrorHandler from "./middlewares/error.middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import authenticate from "./middlewares/authenticate.middleware.js";
import authorize from "./middlewares/authorize.middleware.js";
import employeeRoutes from "./modules/employees/employee.routes.js";
import categoryRoutes from "./modules/categories/category.routes.js";
import subcategoryRoutes from "./modules/subcategories/subcategory.routes.js";
import brandRoutes from "./modules/brands/brand.routes.js";
import productRoutes from "./modules/products/product.routes.js";
import stockRoutes from "./modules/stock/stock-receipt.routes.js";
import stockAdjustmentRoutes from "./modules/stock/stock-adjustment.routes.js";
import stockWriteOffRoutes from "./modules/stock/stock-write-off.routes.js";
import quarantineRoutes from "./modules/quarantine/quarantine.routes.js";
import batchPriceRoutes from "./modules/stock/batch-price.routes.js";
import salesOrderRoutes from "./modules/sales-order/sales-order.routes.js";
import inventoryRoutes from "./modules/inventory/inventory.routes.js";
import paymentRoutes from "./modules/payment/payment.routes.js";
import checkoutRoutes from "./modules/checkout/checkout.routes.js";
import returnsRoutes from "./modules/returns/returns.routes.js";
import reportsRoutes from "./modules/reports/reports.routes.js";
import productRequestsRoutes from "./modules/product-requests/product-requests.routes.js";
import supplierRoutes from "./modules/suppliers/supplier.routes.js";
import supplierInvoiceRoutes from "./modules/supplier-invoices/supplier-invoice.routes.js";
import notificationRoutes from "./modules/notifications/notification.routes.js";
import websiteAssetRoutes from "./modules/website-assets/website-asset.routes.js";
import expenseCategoryRoutes from "./modules/expense-categories/expense-category.routes.js";


import managerProfileImageRoutes from "./modules/website-assets/website-asset.profile.routes.js";
import publicWebsiteAssetRoutes from "./modules/website-assets/website-asset.public.routes.js";
import expenseRoutes from "./modules/expenses/expense.routes.js";
import imagekitRoutes from "./modules/imagekit/imagekit.routes.js";

dotenv.config();

export const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "http://localhost:3001",
  "https://pharmashowcase.vercel.app",
  "https://pharmacy-management-system-seven-coral.vercel.app",
  "https://pharmacy-management-system-1ge55ntau-tesfamicaels-projects.vercel.app",
];

app.use(helmet());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error("Blocked by CORS:", origin);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/subcategories", subcategoryRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/products", productRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/stock/receipts", stockRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/supplier-invoices", supplierInvoiceRoutes);
app.use("/api/stock/write-offs", stockWriteOffRoutes);
app.use("/api/stock/adjustments", stockAdjustmentRoutes);
app.use("/api/stock/quarantine", quarantineRoutes);
app.use("/api/stock/prices", batchPriceRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/sales-orders", salesOrderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/returns", returnsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/product-requests", productRequestsRoutes);
app.use("/api/imagekit", imagekitRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/expense-categories", expenseCategoryRoutes);
app.use("/api/website-assets", websiteAssetRoutes);
app.use("/api/manager/profile-image", managerProfileImageRoutes);
app.use("/api/public/website-assets", publicWebsiteAssetRoutes);

app.get(
  "/api/test/manager",
  authenticate,
  authorize("MANAGER"),
  (req, res) => {
    res.status(200).json({
      status: "success",
      message: "Welcome Manager",
      user: req.user,
    });
  }
);

app.get("/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      status: "success",
      message: "Pharmacy API and database are healthy",
    });
  } catch (error) {
    console.error("Health check failed:", error);

    return res.status(503).json({
      status: "error",
      message: "Database is unavailable",
    });
  }
});

app.use(globalErrorHandler);

export default app;
