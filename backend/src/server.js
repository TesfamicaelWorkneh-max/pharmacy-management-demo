
import { app } from "./app.js";
import { prisma } from "./config/database.js";
import dotenv from "dotenv";

import {
  startExpiryNotificationScheduler,
  stopExpiryNotificationScheduler,
} from "./modules/inventory/inventory.expiry-notification.scheduler.js";

dotenv.config();

const PORT = process.env.PORT || 5000;

let server;
let isShuttingDown = false;

const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`Received ${signal}. Shutting down gracefully...`);

  stopExpiryNotificationScheduler();

  server.close(async () => {
    console.log("HTTP server closed.");

    try {
      await prisma.$disconnect();

      console.log("Database connection closed.");

      process.exit(0);
    } catch (error) {
      console.error("Error disconnecting Prisma:", error);
      process.exit(1);
    }
  });
};

try {
  await prisma.$connect();

  server = app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);

    // Start automatic stock expiry notifications.
    startExpiryNotificationScheduler();
  });

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));
} catch (error) {
  console.error("Server startup failed:", error);

  stopExpiryNotificationScheduler();

  await prisma.$disconnect().catch(() => {});

  process.exit(1);
}
