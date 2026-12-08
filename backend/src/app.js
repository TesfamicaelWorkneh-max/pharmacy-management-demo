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
import inventoryRoutes from "./modules/inventory/inventory.routes.js";
dotenv.config();
export const app = express();
app.use(helmet());
app.use(cors({
  origin: "http://localhost:3001",
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/subcategories", subcategoryRoutes);
app.use("/api/brands", brandRoutes);
app.use("/api/products", productRoutes);
app.use("/api/stock/receipts", stockRoutes);
app.use("/api/stock/receipts", stockRoutes);
app.use("/api/stock/adjustments", stockAdjustmentRoutes);
app.use("/api/inventory", inventoryRoutes);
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