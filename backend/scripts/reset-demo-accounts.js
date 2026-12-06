
import "dotenv/config";
import bcrypt from "bcrypt";
import { prisma } from "../src/config/database.js";

const DEMO_PASSWORD = "12345678";

const demoAccounts = [
  {
    username: "manager",
    role: "MANAGER",
  },
  {
    username: "seller",
    role: "SELLER",
  },
  {
    username: "cashier",
    role: "CASHIER",
  },
];

async function resetDemoAccounts() {
  try {
    console.log("Preparing demonstration accounts...");

    // Hash the password before starting the transaction.
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

    await prisma.$transaction(async (tx) => {
      // Remove all existing sessions.
      await tx.session.deleteMany();

      // Remove all existing user accounts.
      await tx.user.deleteMany();

      // Create the three demonstration accounts.
      await tx.user.createMany({
        data: demoAccounts.map((account) => ({
          username: account.username,
          passwordHash,
          role: account.role,
          isActive: true,
        })),
      });
    });

    console.log("\nDemo accounts created successfully!\n");

    for (const account of demoAccounts) {
      console.log(
        `Username: ${account.username} | Role: ${account.role} | Password: ${DEMO_PASSWORD}`
      );
    }

    console.log("\nYour pharmacy is ready for the demonstration.");
  } catch (error) {
    console.error("Failed to reset demo accounts:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

resetDemoAccounts();
