
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as supplierService from "./supplier.service.js";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const uniqueSuffix = () => randomBytes(5).toString("hex");

const createTestSupplier = async (label) => {
  const suffix = uniqueSuffix();

  return supplierService.createSupplier({
    name: `SERVICE-${label}-${suffix}`,
    phone: "+251911234567",
    email: `${suffix}@example.com`,
    address: "Addis Ababa",
    contactName: "Test Contact",
    notes: "Supplier service integration test",
  });
};

const cleanupSuppliers = async (supplierIds) => {
  if (supplierIds.length === 0) return;

  await prisma.supplier.deleteMany({
    where: {
      id: {
        in: supplierIds,
      },
    },
  });
};

const assertAppError = async (
  promise,
  expectedStatus,
  expectedMessage
) => {
  await assert.rejects(promise, (error) => {
    assert.equal(error.statusCode, expectedStatus);
    assert.equal(error.message, expectedMessage);

    return true;
  });
};

// --------------------------------------------------
// CREATE SUPPLIER
// --------------------------------------------------

test("creates a supplier successfully", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("CREATE");
    supplierIds.push(supplier.id);

    assert.ok(supplier.id);
    assert.equal(supplier.isActive, true);
    assert.match(supplier.name, /^SERVICE-CREATE-/);
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("rejects duplicate supplier names", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("DUPLICATE");
    supplierIds.push(supplier.id);

    await assertAppError(
      supplierService.createSupplier({
        name: supplier.name,
      }),
      409,
      "A supplier with this name already exists."
    );
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("rejects duplicate supplier names without case sensitivity", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("CASE");
    supplierIds.push(supplier.id);

    await assertAppError(
      supplierService.createSupplier({
        name: supplier.name.toUpperCase(),
      }),
      409,
      "A supplier with this name already exists."
    );
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

// --------------------------------------------------
// GET SUPPLIERS
// --------------------------------------------------

test("gets active suppliers by default", async () => {
  const supplierIds = [];

  try {
    const activeSupplier = await createTestSupplier("ACTIVE");
    const inactiveSupplier = await createTestSupplier("INACTIVE");

    supplierIds.push(activeSupplier.id, inactiveSupplier.id);

    await supplierService.deactivateSupplier(inactiveSupplier.id);

    const suppliers = await supplierService.getAllSuppliers();

    assert.ok(
      suppliers.some((item) => item.id === activeSupplier.id)
    );

    assert.equal(
      suppliers.some((item) => item.id === inactiveSupplier.id),
      false
    );
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("includes inactive suppliers when requested", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("INCLUDE-INACTIVE");
    supplierIds.push(supplier.id);

    await supplierService.deactivateSupplier(supplier.id);

    const suppliers = await supplierService.getAllSuppliers(true);

    const found = suppliers.find((item) => item.id === supplier.id);

    assert.ok(found);
    assert.equal(found.isActive, false);
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("gets a supplier by ID", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("GET-BY-ID");
    supplierIds.push(supplier.id);

    const found = await supplierService.getSupplierById(supplier.id);

    assert.equal(found.id, supplier.id);
    assert.equal(found.name, supplier.name);
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("returns 404 when getting a missing supplier", async () => {
  const missingId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

  await assertAppError(
    supplierService.getSupplierById(missingId),
    404,
    "Supplier not found."
  );
});

// --------------------------------------------------
// UPDATE SUPPLIER
// --------------------------------------------------

test("updates supplier information", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("UPDATE");
    supplierIds.push(supplier.id);

    const updated = await supplierService.updateSupplier(
      supplier.id,
      {
        phone: "+251922222222",
        address: "Updated Addis Ababa",
      }
    );

    assert.equal(updated.id, supplier.id);
    assert.equal(updated.phone, "+251922222222");
    assert.equal(updated.address, "Updated Addis Ababa");
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("returns 404 when updating a missing supplier", async () => {
  const missingId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

  await assertAppError(
    supplierService.updateSupplier(missingId, {
      name: "Updated Supplier",
    }),
    404,
    "Supplier not found."
  );
});

test("rejects updating a supplier to another supplier's name", async () => {
  const supplierIds = [];

  try {
    const first = await createTestSupplier("UPDATE-DUPLICATE-ONE");
    const second = await createTestSupplier("UPDATE-DUPLICATE-TWO");

    supplierIds.push(first.id, second.id);

    await assertAppError(
      supplierService.updateSupplier(second.id, {
        name: first.name,
      }),
      409,
      "A supplier with this name already exists."
    );
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

// --------------------------------------------------
// ACTIVATE / DEACTIVATE
// --------------------------------------------------

test("activates and deactivates a supplier", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("STATUS");
    supplierIds.push(supplier.id);

    const deactivated = await supplierService.deactivateSupplier(
      supplier.id
    );

    assert.equal(deactivated.isActive, false);

    const activated = await supplierService.activateSupplier(
      supplier.id
    );

    assert.equal(activated.isActive, true);
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("rejects deactivating an already inactive supplier", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("ALREADY-INACTIVE");
    supplierIds.push(supplier.id);

    await supplierService.deactivateSupplier(supplier.id);

    await assertAppError(
      supplierService.deactivateSupplier(supplier.id),
      409,
      "This supplier is already inactive."
    );
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("rejects activating an already active supplier", async () => {
  const supplierIds = [];

  try {
    const supplier = await createTestSupplier("ALREADY-ACTIVE");
    supplierIds.push(supplier.id);

    await assertAppError(
      supplierService.activateSupplier(supplier.id),
      409,
      "This supplier is already active."
    );
  } finally {
    await cleanupSuppliers(supplierIds);
  }
});

test("returns 404 when activating or deactivating a missing supplier", async () => {
  const missingId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

  await assertAppError(
    supplierService.activateSupplier(missingId),
    404,
    "Supplier not found."
  );

  await assertAppError(
    supplierService.deactivateSupplier(missingId),
    404,
    "Supplier not found."
  );
});
