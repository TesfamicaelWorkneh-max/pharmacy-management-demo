import { prisma } from "../src/config/database.js";

const ids = {
  manager: "93a54d36-24dc-426f-8580-bc9c2b1bf1b6",
  category: "a1000000-0000-4000-8000-000000000001",
  product: "d821c076-7aec-4ac4-a0bc-1693f31e2737",
  baseUnit: "6bf5326f-dd60-423b-97f5-9acd8962d9d2",
  purchaseUnit: "c69673cb-c389-41b2-802c-c5736f9c3e5b",
};

async function main() {
  const databaseUrl = new URL(process.env.DATABASE_URL);

  if (!databaseUrl.pathname.includes("pharmacy_test_db")) {
    throw new Error("Safety check failed: refusing to seed a non-test database.");
  }

  await prisma.user.upsert({
    where: { id: ids.manager },
    update: {},
    create: {
      id: ids.manager,
      username: "test-manager",
      passwordHash: "test-only-password-hash",
      role: "MANAGER",
    },
  });

  await prisma.category.upsert({
    where: { id: ids.category },
    update: {},
    create: {
      id: ids.category,
      name: "Automated Test Category",
      productProfile: "GENERAL",
    },
  });

  await prisma.product.upsert({
    where: { id: ids.product },
    update: {},
    create: {
      id: ids.product,
      name: "Automated Test Product",
      sku: "AUTOMATED-TEST-PRODUCT",
      categoryId: ids.category,
    },
  });

  await prisma.productUnit.upsert({
    where: { id: ids.baseUnit },
    update: {},
    create: {
      id: ids.baseUnit,
      productId: ids.product,
      name: "Test Base Unit",
      abbreviation: "TU",
      conversionToBaseUnit: "1",
      isBaseUnit: true,
      isSellable: true,
      isPurchasable: true,
    },
  });

  await prisma.productUnit.upsert({
    where: { id: ids.purchaseUnit },
    update: {},
    create: {
      id: ids.purchaseUnit,
      productId: ids.product,
      name: "Test Purchase Unit",
      abbreviation: "TPU",
      conversionToBaseUnit: "10",
      isBaseUnit: false,
      isSellable: false,
      isPurchasable: true,
    },
  });

  console.log("Test fixtures created successfully.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
