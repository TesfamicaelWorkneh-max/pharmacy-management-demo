
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as productRepository from "./product.repository.js";

// --------------------------------------------------
// TEST FIXTURES
// --------------------------------------------------

const suffix = randomBytes(5).toString("hex");

const fixtures = {
  medicineCategory: null,
  generalCategory: null,
  subcategory: null,
  brand: null,
  products: [],
};

const queries = (overrides = {}) => ({
  search: undefined,
  categoryId: undefined,
  subcategoryId: undefined,
  brandId: undefined,
  productProfile: undefined,
  status: "ALL",
  page: 1,
  limit: 20,
  sortBy: "createdAt",
  sortOrder: "desc",
  ...overrides,
});

// --------------------------------------------------
// CREATE TEST PRODUCT
// --------------------------------------------------

const createTestProduct = async ({
  name,
  sku,
  categoryId,
  subcategoryId = null,
  brandId = null,
  isActive = true,
  reorderLevel = "10.000",
  medicineDetails = null,
  barcode,
}) => {
  const product = await prisma.product.create({
    data: {
      name,
      sku,
      categoryId,
      subcategoryId,
      brandId,
      isActive,
      reorderLevel,

      ...(medicineDetails && {
        medicineDetails: {
          create: medicineDetails,
        },
      }),

      units: {
        create: [
          {
            name: "Test Unit",
            abbreviation: "TU",
            barcode,
            conversionToBaseUnit: "1.000000",
            isBaseUnit: true,
            isSellable: true,
            isPurchasable: true,
          },
        ],
      },
    },
  });

  fixtures.products.push(product.id);

  return product;
};

// --------------------------------------------------
// SETUP
// --------------------------------------------------

before(async () => {
  fixtures.medicineCategory = await prisma.category.create({
    data: {
      name: `TEST Medicine ${suffix}`,
      productProfile: "MEDICINE",
    },
  });

  fixtures.generalCategory = await prisma.category.create({
    data: {
      name: `TEST General ${suffix}`,
      productProfile: "GENERAL",
    },
  });

  fixtures.subcategory = await prisma.subcategory.create({
    data: {
      name: `TEST Tablets ${suffix}`,
      categoryId: fixtures.medicineCategory.id,
    },
  });

  fixtures.brand = await prisma.brand.create({
    data: {
      name: `TEST Brand ${suffix}`,
    },
  });

  await createTestProduct({
    name: "Paracetamol 500mg",
    sku: `TEST-PARA-${suffix}`,
    categoryId: fixtures.medicineCategory.id,
    subcategoryId: fixtures.subcategory.id,
    brandId: fixtures.brand.id,
    barcode: `TEST-BARCODE-PARA-${suffix}`,
    medicineDetails: {
      genericName: "Acetaminophen",
      strength: "500mg",
      dosageForm: "Tablet",
      requiresPrescription: false,
    },
    reorderLevel: "10.000",
  });

  await createTestProduct({
    name: "Amoxicillin 250mg",
    sku: `TEST-AMOX-${suffix}`,
    categoryId: fixtures.medicineCategory.id,
    subcategoryId: fixtures.subcategory.id,
    brandId: fixtures.brand.id,
    barcode: `TEST-BARCODE-AMOX-${suffix}`,
    medicineDetails: {
      genericName: "Amoxicillin",
      strength: "250mg",
      dosageForm: "Capsule",
      requiresPrescription: true,
    },
    reorderLevel: "20.000",
  });

  await createTestProduct({
    name: "Vitamin C",
    sku: `TEST-VITC-${suffix}`,
    categoryId: fixtures.generalCategory.id,
    barcode: `TEST-BARCODE-VITC-${suffix}`,
    reorderLevel: "5.000",
  });

  await createTestProduct({
    name: "Inactive Test Medicine",
    sku: `TEST-INACTIVE-${suffix}`,
    categoryId: fixtures.medicineCategory.id,
    subcategoryId: fixtures.subcategory.id,
    isActive: false,
    barcode: `TEST-BARCODE-INACTIVE-${suffix}`,
    medicineDetails: {
      genericName: "Inactive Generic",
      strength: "100mg",
      dosageForm: "Tablet",
    },
  });
});

// --------------------------------------------------
// CLEANUP
// --------------------------------------------------

after(async () => {
  if (fixtures.products.length > 0) {
    await prisma.productUnit.deleteMany({
      where: {
        productId: {
          in: fixtures.products,
        },
      },
    });

    await prisma.medicineDetails.deleteMany({
      where: {
        productId: {
          in: fixtures.products,
        },
      },
    });

    await prisma.cosmeticDetails.deleteMany({
      where: {
        productId: {
          in: fixtures.products,
        },
      },
    });

    await prisma.product.deleteMany({
      where: {
        id: {
          in: fixtures.products,
        },
      },
    });
  }

  if (fixtures.subcategory) {
    await prisma.subcategory.delete({
      where: {
        id: fixtures.subcategory.id,
      },
    });
  }

  if (fixtures.medicineCategory) {
    await prisma.category.delete({
      where: {
        id: fixtures.medicineCategory.id,
      },
    });
  }

  if (fixtures.generalCategory) {
    await prisma.category.delete({
      where: {
        id: fixtures.generalCategory.id,
      },
    });
  }

  if (fixtures.brand) {
    await prisma.brand.delete({
      where: {
        id: fixtures.brand.id,
      },
    });
  }
});

// --------------------------------------------------
// SEARCH TESTS
// --------------------------------------------------

test("searches product name case-insensitively", async () => {
  const result = await productRepository.findAllProducts(
    queries({ search: "paracetamol" })
  );

  assert.ok(
    result.products.some(
      (product) => product.sku === `TEST-PARA-${suffix}`
    )
  );
});

test("searches product SKU", async () => {
  const result = await productRepository.findAllProducts(
    queries({ search: `TEST-PARA-${suffix}` })
  );

  assert.equal(result.products.length, 1);
});

test("searches medicine generic name", async () => {
  const result = await productRepository.findAllProducts(
    queries({ search: "acetaminophen" })
  );

  assert.equal(result.products.length, 1);
  assert.equal(
    result.products[0].sku,
    `TEST-PARA-${suffix}`
  );
});

test("searches medicine strength", async () => {
  const result = await productRepository.findAllProducts(
    queries({ search: "500mg" })
  );

  assert.ok(
    result.products.some(
      (product) => product.sku === `TEST-PARA-${suffix}`
    )
  );
});

test("searches dosage form", async () => {
  const result = await productRepository.findAllProducts(
    queries({ search: "tablet" })
  );

  assert.ok(
    result.products.some(
      (product) => product.sku === `TEST-PARA-${suffix}`
    )
  );
});

test("searches brand name", async () => {
  const result = await productRepository.findAllProducts(
    queries({ search: `TEST Brand ${suffix}` })
  );

  assert.equal(result.products.length, 2);
});

test("searches product unit barcode", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      search: `TEST-BARCODE-PARA-${suffix}`,
    })
  );

  assert.equal(result.products.length, 1);
  assert.equal(
    result.products[0].sku,
    `TEST-PARA-${suffix}`
  );
});

// --------------------------------------------------
// FILTER TESTS
// --------------------------------------------------

test("filters products by category", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
    })
  );

  assert.equal(result.total, 3);
  assert.ok(
    result.products.every(
      (product) =>
        product.categoryId === fixtures.medicineCategory.id
    )
  );
});

test("filters products by subcategory", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      subcategoryId: fixtures.subcategory.id,
    })
  );

  assert.equal(result.total, 3);
});

test("filters products by brand", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      brandId: fixtures.brand.id,
    })
  );

  assert.equal(result.total, 2);
});


test("filters products by category product profile", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      productProfile: "MEDICINE",
      categoryId: fixtures.medicineCategory.id,
    })
  );

  assert.equal(result.total, 3);

  assert.ok(
    result.products.every(
      (product) =>
        product.category.productProfile === "MEDICINE"
    )
  );
});

test("filters active products within the test category", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      status: "ACTIVE",
    })
  );

  assert.equal(result.total, 2);

  assert.ok(
    result.products.every((product) => product.isActive)
  );
});

test("filters inactive products within the test category", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      status: "INACTIVE",
    })
  );

  assert.equal(result.total, 1);

  assert.ok(
    result.products.every((product) => !product.isActive)
  );

  assert.equal(
    result.products[0].sku,
    `TEST-INACTIVE-${suffix}`
  );
});


test("combines category, brand, and active status filters", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      brandId: fixtures.brand.id,
      status: "ACTIVE",
    })
  );

  assert.equal(result.total, 2);
});

// --------------------------------------------------
// SORTING TESTS
// --------------------------------------------------

test("sorts products by name ascending", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      sortBy: "name",
      sortOrder: "asc",
    })
  );

  assert.deepEqual(
    result.products.map((product) => product.name),
    [
      "Amoxicillin 250mg",
      "Inactive Test Medicine",
      "Paracetamol 500mg",
    ]
  );
});

test("sorts products by reorder level descending", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      sortBy: "reorderLevel",
      sortOrder: "desc",
    })
  );

  assert.equal(result.products[0].name, "Amoxicillin 250mg");
});

// --------------------------------------------------
// PAGINATION TESTS
// --------------------------------------------------

test("returns correct pagination metadata", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      page: 1,
      limit: 2,
    })
  );

  assert.equal(result.products.length, 2);
  assert.equal(result.total, 3);
});

test("returns the next page without duplicates", async () => {
  const firstPage = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      page: 1,
      limit: 2,
      sortBy: "name",
      sortOrder: "asc",
    })
  );

  const secondPage = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      page: 2,
      limit: 2,
      sortBy: "name",
      sortOrder: "asc",
    })
  );

  assert.equal(firstPage.products.length, 2);
  assert.equal(secondPage.products.length, 1);

  const firstIds = firstPage.products.map((product) => product.id);
  const secondIds = secondPage.products.map((product) => product.id);

  assert.equal(
    firstIds.some((id) => secondIds.includes(id)),
    false
  );
});

test("returns an empty page when the requested page is out of range", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      categoryId: fixtures.medicineCategory.id,
      page: 99,
      limit: 2,
    })
  );

  assert.equal(result.products.length, 0);
  assert.equal(result.total, 3);
});

// --------------------------------------------------
// RESPONSE SHAPE TEST
// --------------------------------------------------

test("product list includes units but does not load batches", async () => {
  const result = await productRepository.findAllProducts(
    queries({
      search: `TEST-PARA-${suffix}`,
    })
  );

  assert.equal(result.products.length, 1);

  const product = result.products[0];

  assert.ok(Array.isArray(product.units));
  assert.ok(product.units.length > 0);

  assert.equal(
    Object.hasOwn(product, "batches"),
    false
  );
});
