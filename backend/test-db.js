
import prisma from "./src/config/database.js";

try {
  const result = await prisma.$queryRaw`
    SELECT 1 AS result
  `;

  console.log("Database connected successfully:");
} catch (error) {
  console.error("Database connection failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
