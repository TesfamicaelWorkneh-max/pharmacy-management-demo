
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

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

    await prisma.$transaction(async (tx) => {
      const usernames = demoAccounts.map(
        (account) => account.username
      );

      // Find existing demonstration accounts.
      const existingUsers = await tx.user.findMany({
        where: {
          username: {
            in: usernames,
          },
        },
        select: {
          id: true,
        },
      });

      // Revoke sessions belonging only to these accounts.
      if (existingUsers.length > 0) {
        await tx.session.deleteMany({
          where: {
            userId: {
              in: existingUsers.map((user) => user.id),
            },
          },
        });
      }

      // Create missing accounts or reset existing ones.
      for (const account of demoAccounts) {
        await tx.user.upsert({
          where: {
            username: account.username,
          },
          create: {
            username: account.username,
            passwordHash,
            role: account.role,
            isActive: true,
          },
          update: {
            passwordHash,
            role: account.role,
            isActive: true,
          },
        });
      }
    });

    console.log("\nDemo accounts prepared successfully!\n");

    for (const account of demoAccounts) {
      console.log(
        `Username: ${account.username} | Role: ${account.role} | Password: ${DEMO_PASSWORD}`
      );
    }

    console.log(
      "\nExisting pharmacy records have been preserved."
    );
  } catch (error) {
    console.error("Failed to prepare demo accounts:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

resetDemoAccounts();
