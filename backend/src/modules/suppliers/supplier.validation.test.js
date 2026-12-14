import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  createSupplierSchema,
  updateSupplierSchema,
  supplierIdSchema,
} from "./supplier.validation.js";

// --------------------------------------------------
// TEST DATA
// --------------------------------------------------

const validSupplier = {
  name: "ABC Pharmaceutical Supplier",
  phone: "+251911234567",
  email: "contact@example.com",
  address: "Addis Ababa",
  contactName: "Abebe",
  notes: "Main medicine supplier",
};

// --------------------------------------------------
// CREATE SUPPLIER TESTS
// --------------------------------------------------

describe("Create supplier validation", () => {
  it("accepts valid supplier data", () => {
    const result = createSupplierSchema.safeParse(validSupplier);

    assert.equal(result.success, true);
  });

  it("trims supplier name", () => {
    const result = createSupplierSchema.safeParse({
      ...validSupplier,
      name: "  ABC Pharmaceutical Supplier  ",
    });

    assert.equal(result.success, true);
    assert.equal(result.data.name, "ABC Pharmaceutical Supplier");
  });

  it("rejects missing supplier name", () => {
    const { name, ...data } = validSupplier;

    const result = createSupplierSchema.safeParse(data);

    assert.equal(result.success, false);
  });

  it("rejects supplier name shorter than 2 characters", () => {
    const result = createSupplierSchema.safeParse({
      ...validSupplier,
      name: "A",
    });

    assert.equal(result.success, false);
  });

  it("rejects supplier name longer than 150 characters", () => {
    const result = createSupplierSchema.safeParse({
      ...validSupplier,
      name: "A".repeat(151),
    });

    assert.equal(result.success, false);
  });

  it("rejects invalid email", () => {
    const result = createSupplierSchema.safeParse({
      ...validSupplier,
      email: "invalid-email",
    });

    assert.equal(result.success, false);
  });

  it("accepts omitted optional fields", () => {
    const result = createSupplierSchema.safeParse({
      name: "ABC Pharmaceutical Supplier",
    });

    assert.equal(result.success, true);
  });

  it("accepts nullable optional fields", () => {
    const result = createSupplierSchema.safeParse({
      name: "ABC Pharmaceutical Supplier",
      phone: null,
      email: null,
      address: null,
      contactName: null,
      notes: null,
    });

    assert.equal(result.success, true);
  });

  it("rejects unknown fields", () => {
    const result = createSupplierSchema.safeParse({
      ...validSupplier,
      isActive: false,
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// UPDATE SUPPLIER TESTS
// --------------------------------------------------

describe("Update supplier validation", () => {
  it("accepts a name update", () => {
    const result = updateSupplierSchema.safeParse({
      name: "Updated Pharmaceutical Supplier",
    });

    assert.equal(result.success, true);
  });

  it("accepts a partial update", () => {
    const result = updateSupplierSchema.safeParse({
      phone: "+251922222222",
    });

    assert.equal(result.success, true);
  });

  it("accepts multiple field updates", () => {
    const result = updateSupplierSchema.safeParse({
      name: "Updated Supplier",
      email: "updated@example.com",
    });

    assert.equal(result.success, true);
  });

  it("rejects an empty update", () => {
    const result = updateSupplierSchema.safeParse({});

    assert.equal(result.success, false);
  });

  it("rejects invalid email during update", () => {
    const result = updateSupplierSchema.safeParse({
      email: "invalid-email",
    });

    assert.equal(result.success, false);
  });

  it("rejects unknown update fields", () => {
    const result = updateSupplierSchema.safeParse({
      isActive: false,
    });

    assert.equal(result.success, false);
  });
});

// --------------------------------------------------
// SUPPLIER ID TESTS
// --------------------------------------------------

describe("Supplier ID validation", () => {
  it("accepts a valid supplier UUID", () => {
    const result = supplierIdSchema.safeParse({
      supplierId: "11111111-1111-4111-8111-111111111111",
    });

    assert.equal(result.success, true);
  });

  it("rejects an invalid supplier UUID", () => {
    const result = supplierIdSchema.safeParse({
      supplierId: "invalid-id",
    });

    assert.equal(result.success, false);
  });

  it("rejects a missing supplier ID", () => {
    const result = supplierIdSchema.safeParse({});

    assert.equal(result.success, false);
  });
});