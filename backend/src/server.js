import { app } from "./app.js";
import { prisma} from "./config/database.js";
import dotenv from "dotenv";
dotenv.config();
const PORT = process.env.PORT || 3000;
let server;
let isShuttingDown = false;
const gracefulShutdown = async (signal) => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log(`Received ${signal}. Shutting down gracefully...`);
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
  });

  process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
  process.on("SIGINT", () => gracefulShutdown("SIGINT"));

} catch (error) {
  console.error("Server startup failed:", error);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
}
