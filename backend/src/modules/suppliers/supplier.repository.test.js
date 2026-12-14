
import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";

import { prisma } from "../../config/database.js";
import * as supplierRepository from "./supplier.repository.js";

// --------------------------------------------------
// TEST HELPERS
// --------------------------------------------------

const createTestSupplier = async (label, overrides = {}) => {
  const suffix = randomBytes(5).toString("hex");

  return supplierRepository.createSupplier({
    name: `TEST-${label}-${suffix}`,
    phone: "+251911234567",
    email: `${suffix}@example.com`,
    address: "Addis Ababa",
    contactName: "Test Contact",
    notes: "Supplier repository integration test",
    ...overrides,
  });
};

const cleanupSupplier = async (supplierId) => {
  if (!supplierId) return;

  await prisma.supplier.deleteMany({
    where: {
      id: supplierId,
    },
  });
};

// --------------------------------------------------
// CREATE AND FIND
// --------------------------------------------------

test("creates a supplier and finds it by ID", async () => {
  let supplierId;

  try {
    const createdSupplier = await createTestSupplier("CREATE");

    supplierId = createdSupplier.id;

    assert.ok(supplierId);
    assert.equal(createdSupplier.isActive, true);
    assert.match(createdSupplier.name, /^TEST-CREATE-/);

    const foundSupplier =
      await supplierRepository.findSupplierById(supplierId);

    assert.ok(foundSupplier);
    assert.equal(foundSupplier.id, supplierId);
    assert.equal(foundSupplier.name, createdSupplier.name);
    assert.equal(foundSupplier.isActive, true);
    assert.equal(foundSupplier._count.stockReceipts, 0);

    console.log("Supplier created and found:", createdSupplier.name);
  } finally {
    await cleanupSupplier(supplierId);
  }
});

// --------------------------------------------------
// FIND BY NAME
// --------------------------------------------------

test("finds a supplier by name without case sensitivity", async () => {
  let supplierId;

  try {
    const createdSupplier = await createTestSupplier(
      "CASE",
      {
        name: `TEST-CASE-${randomBytes(5).toString("hex")}`,
      }
    );

    supplierId = createdSupplier.id;

    const foundSupplier =
      await supplierRepository.findSupplierByName(
        createdSupplier.name.toLowerCase()
      );

    assert.ok(foundSupplier);
    assert.equal(foundSupplier.id, supplierId);
    assert.equal(foundSupplier.name, createdSupplier.name);
  } finally {
    await cleanupSupplier(supplierId);
  }
});

// --------------------------------------------------
// LIST SUPPLIERS
// --------------------------------------------------

test("returns active suppliers by default", async () => {
  let activeSupplierId;
  let inactiveSupplierId;

  try {
    const activeSupplier =
      await createTestSupplier("ACTIVE");

    activeSupplierId = activeSupplier.id;

    const inactiveSupplier =
      await createTestSupplier("INACTIVE");

    inactiveSupplierId = inactiveSupplier.id;

    await supplierRepository.updateSupplierStatus(
      inactiveSupplierId,
      false
    );

    const suppliers =
      await supplierRepository.findAllSuppliers();

    const activeResult = suppliers.find(
      (supplier) => supplier.id === activeSupplierId
    );

    const inactiveResult = suppliers.find(
      (supplier) => supplier.id === inactiveSupplierId
    );

    assert.ok(activeResult);
    assert.equal(activeResult.isActive, true);
    assert.equal(inactiveResult, undefined);
  } finally {
    await cleanupSupplier(activeSupplierId);
    await cleanupSupplier(inactiveSupplierId);
  }
});

test("includes inactive suppliers when requested", async () => {
  let supplierId;

  try {
    const createdSupplier =
      await createTestSupplier("INCLUDE-INACTIVE");

    supplierId = createdSupplier.id;

    await supplierRepository.updateSupplierStatus(
      supplierId,
      false
    );

    const suppliers =
      await supplierRepository.findAllSuppliers({
        includeInactive: true,
      });

    const foundSupplier = suppliers.find(
      (supplier) => supplier.id === supplierId
    );

    assert.ok(foundSupplier);
    assert.equal(foundSupplier.isActive, false);
  } finally {
    await cleanupSupplier(supplierId);
  }
});

// --------------------------------------------------
// UPDATE SUPPLIER
// --------------------------------------------------

test("updates supplier information", async () => {
  let supplierId;

  try {
    const createdSupplier =
      await createTestSupplier("UPDATE");

    supplierId = createdSupplier.id;

    const updatedSupplier =
      await supplierRepository.updateSupplier(
        supplierId,
        {
          name: `UPDATED-${randomBytes(5).toString("hex")}`,
          phone: "+251922222222",
          address: "Updated Addis Ababa",
        }
      );

    assert.equal(updatedSupplier.id, supplierId);
    assert.match(updatedSupplier.name, /^UPDATED-/);
    assert.equal(updatedSupplier.phone, "+251922222222");
    assert.equal(updatedSupplier.address, "Updated Addis Ababa");

    const foundSupplier =
      await supplierRepository.findSupplierById(supplierId);

    assert.equal(foundSupplier.name, updatedSupplier.name);
    assert.equal(foundSupplier.phone, "+251922222222");
  } finally {
    await cleanupSupplier(supplierId);
  }
});

// --------------------------------------------------
// ACTIVATE / DEACTIVATE
// --------------------------------------------------

test("deactivates and reactivates a supplier", async () => {
  let supplierId;

  try {
    const createdSupplier =
      await createTestSupplier("STATUS");

    supplierId = createdSupplier.id;

    const deactivatedSupplier =
      await supplierRepository.updateSupplierStatus(
        supplierId,
        false
      );

    assert.equal(deactivatedSupplier.isActive, false);

    const reactivatedSupplier =
      await supplierRepository.updateSupplierStatus(
        supplierId,
        true
      );

    assert.equal(reactivatedSupplier.isActive, true);

    const foundSupplier =
      await supplierRepository.findSupplierById(supplierId);

    assert.equal(foundSupplier.isActive, true);
  } finally {
    await cleanupSupplier(supplierId);
  }
});
