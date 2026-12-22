
import dotenv from "dotenv";
import bcrypt from "bcrypt";

// Load demo environment BEFORE initializing Prisma.
dotenv.config({ path: ".env.demo", override: true });

const { prisma } = await import("../src/config/database.js");

const employees = [
  { username: "manager", role: "MANAGER", envKey: "DEMO_MANAGER_PASSWORD" },
  { username: "cashier", role: "CASHIER", envKey: "DEMO_CASHIER_PASSWORD" },
  { username: "seller", role: "SELLER", envKey: "DEMO_SELLER_PASSWORD" },
];

const categories = [
  {
    name: "Medicines",
    profile: "MEDICINE",
    subcategories: ["Tablets", "Capsules", "Syrups", "Antibiotics"],
  },
  {
    name: "Cosmetics",
    profile: "COSMETIC",
    subcategories: ["Skin Care", "Hair Care", "Personal Care"],
  },
  {
    name: "General Products",
    profile: "GENERAL",
    subcategories: ["Medical Supplies", "Health Accessories"],
  },
];

const brands = ["Generic Pharma", "HealthCare Plus", "DermaCare", "MedSupply"];

const products = [
  {
    name: "Paracetamol 500mg",
    sku: "DEMO-PAR-500",
    category: "Medicines",
    subcategory: "Tablets",
    brand: "Generic Pharma",
    reorderLevel: 30,
    medicine: {
      genericName: "Paracetamol",
      strength: "500mg",
      dosageForm: "Tablet",
      requiresPrescription: false,
    },
    units: [
      { name: "Tablet", abbreviation: "Tab", conversion: 1, base: true, barcode: "DEMO100001" },
      { name: "Strip", abbreviation: "Strip", conversion: 10, base: false, barcode: "DEMO100002" },
      { name: "Box", abbreviation: "Box", conversion: 100, base: false, barcode: "DEMO100003" },
    ],
  },
  {
    name: "Amoxicillin 500mg",
    sku: "DEMO-AMX-500",
    category: "Medicines",
    subcategory: "Capsules",
    brand: "Generic Pharma",
    reorderLevel: 20,
    medicine: {
      genericName: "Amoxicillin",
      strength: "500mg",
      dosageForm: "Capsule",
      requiresPrescription: true,
    },
    units: [
      { name: "Capsule", abbreviation: "Cap", conversion: 1, base: true, barcode: "DEMO100004" },
      { name: "Box", abbreviation: "Box", conversion: 100, base: false, barcode: "DEMO100005" },
    ],
  },
  {
    name: "Cetirizine 10mg",
    sku: "DEMO-CET-10",
    category: "Medicines",
    subcategory: "Tablets",
    brand: "HealthCare Plus",
    reorderLevel: 25,
    medicine: {
      genericName: "Cetirizine",
      strength: "10mg",
      dosageForm: "Tablet",
      requiresPrescription: false,
    },
    units: [
      { name: "Tablet", abbreviation: "Tab", conversion: 1, base: true, barcode: "DEMO100006" },
      { name: "Box", abbreviation: "Box", conversion: 30, base: false, barcode: "DEMO100007" },
    ],
  },
  {
    name: "ORS Sachet",
    sku: "DEMO-ORS-001",
    category: "Medicines",
    subcategory: "Syrups",
    brand: "HealthCare Plus",
    reorderLevel: 15,
    medicine: {
      genericName: "Oral Rehydration Salts",
      strength: "Standard",
      dosageForm: "Powder Sachet",
      requiresPrescription: false,
    },
    units: [
      { name: "Sachet", abbreviation: "Sachet", conversion: 1, base: true, barcode: "DEMO100008" },
      { name: "Box", abbreviation: "Box", conversion: 20, base: false, barcode: "DEMO100009" },
    ],
  },
  {
    name: "Moisturizing Cream 100ml",
    sku: "DEMO-CRM-100",
    category: "Cosmetics",
    subcategory: "Skin Care",
    brand: "DermaCare",
    reorderLevel: 10,
    cosmetic: {
      productType: "Moisturizer",
      skinType: "All Skin Types",
      netContent: 100,
      netContentUnit: "ml",
    },
    units: [
      { name: "Tube", abbreviation: "Tube", conversion: 1, base: true, barcode: "DEMO100010" },
      { name: "Carton", abbreviation: "Carton", conversion: 12, base: false, barcode: "DEMO100011" },
    ],
  },
  {
    name: "Medical Examination Gloves",
    sku: "DEMO-GLV-001",
    category: "General Products",
    subcategory: "Medical Supplies",
    brand: "MedSupply",
    reorderLevel: 50,
    units: [
      { name: "Pair", abbreviation: "Pair", conversion: 1, base: true, barcode: "DEMO100012" },
      { name: "Box", abbreviation: "Box", conversion: 50, base: false, barcode: "DEMO100013" },
    ],
  },
];

async function seedUsers() {
  for (const employee of employees) {
    const password = process.env[employee.envKey];

    if (!password) {
      throw new Error(`Missing ${employee.envKey} in .env.demo`);
    }

    if (Buffer.byteLength(password, "utf8") > 72) {
      throw new Error(`${employee.envKey} exceeds 72 UTF-8 bytes`);
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await prisma.user.upsert({
      where: { username: employee.username },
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

    console.log(`Demo account ready: ${employee.username}`);
  }
}

async function seedCatalog() {
  const categoryMap = new Map();
  const subcategoryMap = new Map();
  const brandMap = new Map();

  for (const categoryData of categories) {
    const category = await prisma.category.upsert({
      where: { name: categoryData.name },
      update: {
        productProfile: categoryData.profile,
        isActive: true,
      },
      create: {
        name: categoryData.name,
        productProfile: categoryData.profile,
        isActive: true,
      },
    });

    categoryMap.set(category.name, category);

    for (const subcategoryName of categoryData.subcategories) {
      const subcategory = await prisma.subcategory.upsert({
        where: {
          categoryId_name: {
            categoryId: category.id,
            name: subcategoryName,
          },
        },
        update: { isActive: true },
        create: {
          categoryId: category.id,
          name: subcategoryName,
          isActive: true,
        },
      });

      subcategoryMap.set(
        `${category.name}:${subcategoryName}`,
        subcategory,
      );
    }
  }

  for (const brandName of brands) {
    const brand = await prisma.brand.upsert({
      where: { name: brandName },
      update: { isActive: true },
      create: {
        name: brandName,
        isActive: true,
      },
    });

    brandMap.set(brandName, brand);
  }

  for (const item of products) {
    const category = categoryMap.get(item.category);

    const subcategory = subcategoryMap.get(
      `${item.category}:${item.subcategory}`,
    );

    const brand = brandMap.get(item.brand);

    const product = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: item.name,
        categoryId: category.id,
        subcategoryId: subcategory.id,
        brandId: brand.id,
        reorderLevel: item.reorderLevel,
        isActive: true,
      },
      create: {
        name: item.name,
        sku: item.sku,
        categoryId: category.id,
        subcategoryId: subcategory.id,
        brandId: brand.id,
        reorderLevel: item.reorderLevel,
        isActive: true,
      },
    });

    if (item.medicine) {
      await prisma.medicineDetails.upsert({
        where: { productId: product.id },
        update: item.medicine,
        create: {
          productId: product.id,
          ...item.medicine,
        },
      });
    }

    if (item.cosmetic) {
      await prisma.cosmeticDetails.upsert({
        where: { productId: product.id },
        update: item.cosmetic,
        create: {
          productId: product.id,
          ...item.cosmetic,
        },
      });
    }

    for (const unit of item.units) {
      await prisma.productUnit.upsert({
        where: {
          productId_name: {
            productId: product.id,
            name: unit.name,
          },
        },
        update: {
          abbreviation: unit.abbreviation,
          conversionToBaseUnit: unit.conversion,
          isBaseUnit: unit.base,
          isSellable: true,
          isPurchasable: !unit.base,
          isActive: true,
          barcode: unit.barcode,
        },
        create: {
          productId: product.id,
          name: unit.name,
          abbreviation: unit.abbreviation,
          conversionToBaseUnit: unit.conversion,
          isBaseUnit: unit.base,
          isSellable: true,
          isPurchasable: !unit.base,
          isActive: true,
          barcode: unit.barcode,
        },
      });
    }

    console.log(`Demo product seeded: ${item.name}`);
  }
}

try {
  await seedUsers();
  await seedCatalog();

  console.log("Demo users and catalog seeded successfully.");
} catch (error) {
  console.error("Demo seed failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
