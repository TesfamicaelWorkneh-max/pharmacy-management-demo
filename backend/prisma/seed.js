
import bcrypt from "bcrypt";
import { prisma } from "../src/config/database.js";
import dotenv from "dotenv";
dotenv.config();
const employees = [
  {
    username: "manager",
    role: "MANAGER",
    password: process.env.SEED_MANAGER_PASSWORD,
  },
  {
    username: "cashier",
    role: "CASHIER",
    password: process.env.SEED_CASHIER_PASSWORD,
  },
  {
    username: "seller",
    role: "SELLER",
    password: process.env.SEED_SELLER_PASSWORD,
  },
];

const seedUsers = async () => {
  for (const employee of employees) {
    if (!employee.password) {
      throw new Error(
        `Missing seed password for ${employee.username}`
      );
    }

    if (Buffer.byteLength(employee.password, "utf8") > 72) {
      throw new Error(
        `Password for ${employee.username} exceeds 72 UTF-8 bytes`
      );
    }

    const passwordHash = await bcrypt.hash(employee.password, 12);

    await prisma.user.upsert({
      where: {
        username: employee.username,
      },
      update: {},
      create: {
        username: employee.username,
        passwordHash,
        role: employee.role,
        isActive: true,
      },
    });

    console.log(`Seeded account: ${employee.username}`);
  }
};

try {
  await seedUsers();
  console.log("Development users seeded successfully.");
} catch (error) {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
