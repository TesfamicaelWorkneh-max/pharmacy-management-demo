
import bcrypt from "bcrypt";
import { prisma } from "../src/config/database.js";

const employees = [
  {
    username: "manager",
    role: "MANAGER",
    password:
      process.env.DEMO_MANAGER_PASSWORD ||
      process.env.SEED_MANAGER_PASSWORD,
  },
  {
    username: "cashier",
    role: "CASHIER",
    password:
      process.env.DEMO_CASHIER_PASSWORD ||
      process.env.SEED_CASHIER_PASSWORD,
  },
  {
    username: "seller",
    role: "SELLER",
    password:
      process.env.DEMO_SELLER_PASSWORD ||
      process.env.SEED_SELLER_PASSWORD,
  },
];

const seedUsers = async () => {
  for (const employee of employees) {
    if (!employee.password) {
      throw new Error(
        `Missing password for ${employee.username}`
      );
    }

    if (
      Buffer.byteLength(employee.password, "utf8") > 72
    ) {
      throw new Error(
        `Password for ${employee.username} exceeds 72 UTF-8 bytes`
      );
    }

    const passwordHash = await bcrypt.hash(
      employee.password,
      12
    );

    await prisma.user.upsert({
      where: {
        username: employee.username,
      },
      update: {
        passwordHash,
        role: employee.role,
        isActive: true,
      },
      create: {
        username: employee.username,
        passwordHash,
        role: employee.role,
        isActive: true,
      },
    });

    console.log(
      `Created or updated demo account: ${employee.username}`
    );
  }
};

try {
  await seedUsers();
  console.log("Demo users seeded successfully.");
} catch (error) {
  console.error("Seeding failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
