import { randomBytes } from "node:crypto";

import * as returnsRepository from "./returns.repository.js";
import AppError from "../../utils/appError.js";
import {
  calculateProportionalAmount,
  addBaseQuantity,
} from "./returns.calculations.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await returnsRepository.runTransaction(callback);
    } catch (error) {
      const conflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name === "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!conflict || attempt === 3) throw error;
    }
  }
};

// --------------------------------------------------
// ACTOR / DATE / NUMBER HELPERS
// --------------------------------------------------

const assertRole = (actor, role, action) => {
  if (!actor?.id || !actor?.role) {
    throw new AppError("Authenticated user information is required.", 401);
  }
  if (actor.role !== role) {
    throw new AppError(`Only ${role.toLowerCase()} users can ${action}.`, 403);
  }
};

const getAddisDateString = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const generateReturnNumber = () => {
  const date = getAddisDateString().replaceAll("-", "");
  const suffix = randomBytes(4).toString("hex").toUpperCase();
  return `RET-${date}-${suffix}`;
};

const toUnits = (value, scale, field = "decimal") => {
  const text = String(value);
  if (!/^\d+(?:\.\d+)?$/.test(text)) {
    throw new AppError(`Invalid ${field}.`, 400);
  }
  const [whole, fraction = ""] = text.split(".");
  if (fraction.length > scale) {
    throw new AppError(`${field} exceeds ${scale} decimal places.`, 400);
  }
  return BigInt(whole) * 10n ** BigInt(scale) +
    BigInt(fraction.padEnd(scale, "0") || "0");
};

const fromUnits = (value, scale) => {
  const factor = 10n ** BigInt(scale);
  return `${value / factor}.${String(value % factor).padStart(scale, "0")}`;
};







const isPositive = (value, scale) => toUnits(value, scale) > 0n;

const getTodayDate = () => new Date(`${getAddisDateString()}T00:00:00.000Z`);

const assertReturnExists = (record) => {
  if (!record) throw new AppError("Sales return not found.", 404);
  return record;
};

const lockSaleAndReturn = async (returnId, tx) => {
  // Read the parent ID first, then acquire locks in a consistent order:
  // Sale -> SaleReturn. This serializes requests and approval/payouts
  // against the same completed sale.
  const initial = await returnsRepository.findSaleReturnById(returnId, tx);
  assertReturnExists(initial);

  const saleLocked = await returnsRepository.lockSale(initial.sale.id, tx);
  if (!saleLocked) throw new AppError("Completed sale not found.", 404);

  const returnLocked = await returnsRepository.lockSaleReturn(returnId, tx);
  if (!returnLocked) throw new AppError("Sales return not found.", 404);

  return assertReturnExists(
    await returnsRepository.findSaleReturnById(returnId, tx)
  );
};

// --------------------------------------------------
// RETURNABLE QUANTITY
// --------------------------------------------------

const calculateReservedQuantities = (existingItems) => {
  const reserved = new Map();

  for (const item of existingItems) {
    const status = item.saleReturn.status;
    const quantity = status === "PENDING"
      ? item.requestedBaseQuantity
      : item.approvedBaseQuantity;

    if (quantity === null || quantity === undefined) continue;

    const units = toUnits(quantity, 3, "previously returned quantity");
    reserved.set(
      item.allocationId,
      (reserved.get(item.allocationId) || 0n) + units
    );
  }

  return reserved;
};

const buildSaleAllocationMap = (sale) => {
  const map = new Map();
  for (const item of sale.items) {
    for (const allocation of item.batchAllocations) {
      map.set(allocation.id, { saleItem: item, allocation });
    }
  }
  return map;
};

// --------------------------------------------------
// READ
// --------------------------------------------------

export const getAllSaleReturns = async (actor) => {
  if (!["CASHIER", "MANAGER"].includes(actor?.role)) {
    throw new AppError("Only cashiers and managers can view sales returns.", 403);
  }
  return returnsRepository.findAllSaleReturns();
};

export const getSaleReturnById = async (returnId, actor) => {
  if (!["CASHIER", "MANAGER"].includes(actor?.role)) {
    throw new AppError("Only cashiers and managers can view sales returns.", 403);
  }
  if (!returnId) throw new AppError("Sales return ID is required.", 400);
  return assertReturnExists(
    await returnsRepository.findSaleReturnById(returnId)
  );
};

export const getEligibleSaleItems = async (saleId, actor) => {
  assertRole(actor, "CASHIER", "register a sales return");
  if (!saleId) throw new AppError("Sale ID is required.", 400);

  const sale = await returnsRepository.findSaleWithAllocations(saleId);
  if (!sale) throw new AppError("Completed sale not found.", 404);

  const allocations = sale.items.flatMap((item) =>
    item.batchAllocations.map((allocation) => allocation)
  );

  const previous = allocations.length
    ? await returnsRepository.findReturnItemsForAllocations(
        allocations.map((allocation) => allocation.id)
      )
    : [];

  const reserved = calculateReservedQuantities(previous);

  return {
    sale: {
      id: sale.id,
      saleNumber: sale.saleNumber,
      soldAt: sale.soldAt,
      totalAmount: sale.totalAmount,
    },
    items: sale.items.map((item) => ({
      saleItemId: item.id,
      productName: item.productNameSnapshot,
      sku: item.skuSnapshot,
      unitName: item.unitNameSnapshot,
      unitAbbreviation: item.unitAbbreviationSnapshot,
      quantitySold: item.quantity,
      unitConversionToBase: item.unitConversionSnapshot,
      allocations: item.batchAllocations.map((allocation) => {
        const allocated = toUnits(
          allocation.allocatedBaseQuantity, 3, "allocated quantity"
        );
        const alreadyReserved = reserved.get(allocation.id) || 0n;
        const available = allocated > alreadyReserved
          ? allocated - alreadyReserved
          : 0n;
        return {
          allocationId: allocation.id,
          productBatchId: allocation.productBatchId,
          batchNumber: allocation.productBatch.batchNumber,
          batchStatus: allocation.productBatch.status,
          expiryDate: allocation.productBatch.expiryDate,
          allocatedBaseQuantity: allocation.allocatedBaseQuantity,
          previouslyReservedBaseQuantity: fromUnits(alreadyReserved, 3),
          returnableBaseQuantity: fromUnits(available, 3),
          sellingPricePerSaleUnit: allocation.sellingPricePerSaleUnit,
          lineAmount: allocation.lineAmount,
        };
      }),
    })),
  };
};

// --------------------------------------------------
// CASHIER CREATES A RETURN REQUEST
// --------------------------------------------------

export const createSaleReturn = async (saleId, data, actor) => {
  assertRole(actor, "CASHIER", "register a sales return");

  if (!saleId) throw new AppError("Sale ID is required.", 400);
  if (!Array.isArray(data.items) || data.items.length === 0) {
    throw new AppError("At least one returned sale allocation is required.", 400);
  }

  const allocationIds = data.items.map((item) => item.allocationId);
  if (new Set(allocationIds).size !== allocationIds.length) {
    throw new AppError("Each sale batch allocation may appear only once in a return request.", 400);
  }

  const created = await runTransactionWithRetry(async (tx) => {
    const locked = await returnsRepository.lockSale(saleId, tx);
    if (!locked) throw new AppError("Completed sale not found.", 404);

    const sale = await returnsRepository.findSaleWithAllocations(saleId, tx);
    if (!sale) throw new AppError("Completed sale not found.", 404);

    const allocationMap = buildSaleAllocationMap(sale);
    const existing = await returnsRepository.findReturnItemsForAllocations(
      allocationIds, tx
    );
    const reserved = calculateReservedQuantities(existing);

    const items = data.items.map((requested) => {
      const match = allocationMap.get(requested.allocationId);
      if (!match) {
        throw new AppError(
          `Sale allocation "${requested.allocationId}" does not belong to this sale.`,
          400
        );
      }

      const requestedUnits = toUnits(requested.quantity, 3, "return quantity");
      if (requestedUnits <= 0n) {
        throw new AppError("Return quantity must be greater than zero.", 400);
      }

      const soldUnits = toUnits(
        match.allocation.allocatedBaseQuantity, 3, "sold allocation quantity"
      );
      const reservedUnits = reserved.get(requested.allocationId) || 0n;
      const available = soldUnits - reservedUnits;

      if (requestedUnits > available) {
        throw new AppError(
          `Return quantity exceeds the remaining returnable quantity for batch ${match.allocation.productBatch.batchNumber}. Available: ${fromUnits(available > 0n ? available : 0n, 3)}.`,
          409
        );
      }

      return {
        saleItemId: match.saleItem.id,
        allocationId: match.allocation.id,
        productId: match.saleItem.productId,
        productBatchId: match.allocation.productBatchId,
        requestedBaseQuantity: fromUnits(requestedUnits, 3),
        itemCondition: requested.itemCondition,
      };
    });

    return returnsRepository.createSaleReturn(
      {
        returnNumber: generateReturnNumber(),
        saleId,
        reason: data.reason,
        notes: data.notes,
        requestedById: actor.id,
        items,
      },
      tx
    );
  });

  return returnsRepository.findSaleReturnById(created.id);
};

// --------------------------------------------------
// MANAGER APPROVES A RETURN
// --------------------------------------------------



export const approveSaleReturn = async (returnId, data, actor) => {
  assertRole(actor, "MANAGER", "approve sales returns");
  if (!returnId) throw new AppError("Sales return ID is required.", 400);

  return runTransactionWithRetry(async (tx) => {
    const record = await lockSaleAndReturn(returnId, tx);
    if (record.status !== "PENDING") {
      throw new AppError(`Only pending returns can be approved. Current status: ${record.status}.`, 409);
    }

    if (!Array.isArray(data.items) || data.items.length !== record.items.length) {
      throw new AppError("Approval must include a decision for every return item.", 400);
    }

    const byId = new Map(record.items.map((item) => [item.id, item]));
    const submittedIds = data.items.map((item) => item.returnItemId);
    if (new Set(submittedIds).size !== submittedIds.length ||
        submittedIds.some((id) => !byId.has(id))) {
      throw new AppError("Approval contains duplicate or unknown return items.", 400);
    }

    const positiveItems = data.items.filter((item) =>
      isPositive(item.approvedQuantity, 3)
    );
    if (!positiveItems.length) {
      throw new AppError("Approve at least one positive return quantity. Use rejection to decline the entire request.", 400);
    }

    const batchIds = record.items.map((item) => item.productBatchId);
    await returnsRepository.lockProductBatches(batchIds, tx);

    // Re-read batch status and quantities after acquiring the locks.
    const sale = await returnsRepository.findSaleWithAllocations(record.sale.id, tx);
    const allocationMap = buildSaleAllocationMap(sale);
    const now = new Date();
    const today = getTodayDate();
    let totalRefundUnits = 0n;

    for (let index = 0; index < data.items.length; index++) {
      const decision = data.items[index];
      const item = byId.get(decision.returnItemId);
      const approvedUnits = toUnits(decision.approvedQuantity, 3, "approved quantity");
      const requestedUnits = toUnits(item.requestedBaseQuantity, 3, "requested quantity");

      if (approvedUnits < 0n || approvedUnits > requestedUnits) {
        throw new AppError("Approved quantity cannot exceed the requested quantity.", 400);
      }

      if (approvedUnits === 0n) {
        if (decision.disposition) {
          throw new AppError("Disposition must be omitted when approved quantity is zero.", 400);
        }
        await returnsRepository.updateSaleReturnItemApproval(
          item.id,
          {
            approvedBaseQuantity: "0.000",
            disposition: null,
            refundAmount: "0.00",
            costAmount: "0.000000",
          },
          tx
        );
        continue;
      }

      if (!["RESTOCK", "QUARANTINE", "WRITE_OFF"].includes(decision.disposition)) {
        throw new AppError("A valid disposition is required for each approved return item.", 400);
      }

      const match = allocationMap.get(item.allocationId);
      if (!match || match.saleItem.id !== item.saleItemId) {
        throw new AppError("Return item no longer matches its original sale allocation.", 409);
      }

      const allocation = match.allocation;
      const batch = allocation.productBatch;
      const approvedQuantity = fromUnits(approvedUnits, 3);

      const previousItems = await returnsRepository.findApprovedReturnItemsForAllocation(
        item.allocationId, tx
      );
      const previousRefundUnits = previousItems.reduce(
        (sum, previous) => sum + toUnits(previous.refundAmount || "0", 2, "previous refund"),
        0n
      );

      const calculatedRefund = toUnits(
        calculateProportionalAmount(
          allocation.lineAmount,
          approvedQuantity,
          allocation.allocatedBaseQuantity,
          2
        ),
        2,
        "calculated refund"
      );

      const allocationTotal = toUnits(allocation.lineAmount, 2, "allocation sale amount");
      const remainingAllocationRefund = allocationTotal > previousRefundUnits
        ? allocationTotal - previousRefundUnits
        : 0n;
      const refundUnits = calculatedRefund > remainingAllocationRefund
        ? remainingAllocationRefund
        : calculatedRefund;

      const calculatedCost = toUnits(
        calculateProportionalAmount(
          allocation.costAmount,
          approvedQuantity,
          allocation.allocatedBaseQuantity,
          6
        ),
        6,
        "calculated cost"
      );

      let quantityBefore = null;
      let quantityAfter = null;
      let returnBatchId = null;

      if (decision.disposition === "RESTOCK") {
        if (item.itemCondition !== "SEALED") {
          throw new AppError(
            `Batch ${batch.batchNumber} cannot be restocked because the returned item condition is ${item.itemCondition}. Choose QUARANTINE or WRITE_OFF.`,
            409
          );
        }

        if (batch.status !== "ACTIVE" ||
            (batch.expiryDate && batch.expiryDate < today)) {
          throw new AppError(
            `Batch ${batch.batchNumber} is not eligible for restocking. Choose QUARANTINE or WRITE_OFF.`,
            409
          );
        }

        quantityBefore = batch.remainingQuantity.toString();
        quantityAfter = addBaseQuantity(quantityBefore, approvedQuantity);
        await returnsRepository.updateBatchQuantity(
          batch.id, quantityAfter, tx
        );
      } else if (decision.disposition === "QUARANTINE") {
        const quarantineBatch = await returnsRepository.createQuarantineBatch(
          {
            productId: item.productId,
            batchNumber: `RT-${record.returnNumber}-${index + 1}`,
            purchasePrice: allocation.unitCostSnapshot,
            sellingPrice: batch.sellingPrice,
            quantity: approvedQuantity,
            expiryDate: batch.expiryDate,
            receivedAt: now,
            unitPrices: batch.unitPrices,
          },
          tx
        );
        returnBatchId = quarantineBatch.id;
        quantityBefore = "0.000";
        quantityAfter = approvedQuantity;
      }

      if (decision.disposition !== "WRITE_OFF") {
        const movementBatchId = returnBatchId || batch.id;
        const movementCost = allocation.unitCostSnapshot.toString();

        await returnsRepository.createStockMovement(
          {
            productId: item.productId,
            productBatchId: movementBatchId,
            quantityDelta: approvedQuantity,
            quantityBefore,
            quantityAfter,
            unitCostSnapshot: movementCost,
            referenceId: item.id,
            reason: `Approved customer return ${record.returnNumber}.`,
            notes: data.reviewNotes,
            createdById: actor.id,
            occurredAt: now,
          },
          tx
        );
      }

      await returnsRepository.updateSaleReturnItemApproval(
        item.id,
        {
          approvedBaseQuantity: approvedQuantity,
          disposition: decision.disposition,
          refundAmount: fromUnits(refundUnits, 2),
          costAmount: fromUnits(calculatedCost, 6),
          quantityBefore,
          quantityAfter,
          returnBatchId,
        },
        tx
      );

      totalRefundUnits += refundUnits;
    }

    const previousSaleReturns = await returnsRepository.findApprovedReturnsForSale(
      record.sale.id, tx
    );
    const previousSaleRefundUnits = previousSaleReturns.reduce(
      (sum, previous) => sum + toUnits(previous.refundAmount, 2, "previous sale refund"),
      0n
    );
    const saleTotalUnits = toUnits(record.sale.totalAmount, 2, "sale total");
    if (previousSaleRefundUnits + totalRefundUnits > saleTotalUnits) {
      throw new AppError("Approved refunds would exceed the original sale amount.", 409);
    }

    await returnsRepository.updateSaleReturnStatus(
      returnId,
      {
        status: "APPROVED",
        reviewedById: actor.id,
        reviewedAt: now,
        reviewNotes: data.reviewNotes ?? null,
        refundAmount: fromUnits(totalRefundUnits, 2),
        refundStatus: totalRefundUnits > 0n ? "PENDING" : null,
      },
      tx
    );

    return returnsRepository.findSaleReturnById(returnId, tx);
  });
};

// --------------------------------------------------
// MANAGER REJECTS A RETURN
// --------------------------------------------------

export const rejectSaleReturn = async (returnId, reason, actor) => {
  assertRole(actor, "MANAGER", "reject sales returns");
  if (!returnId) throw new AppError("Sales return ID is required.", 400);

  return runTransactionWithRetry(async (tx) => {
    const record = await lockSaleAndReturn(returnId, tx);
    if (record.status !== "PENDING") {
      throw new AppError(`Only pending returns can be rejected. Current status: ${record.status}.`, 409);
    }

    await returnsRepository.updateSaleReturnStatus(
      returnId,
      {
        status: "REJECTED",
        reviewedById: actor.id,
        reviewedAt: new Date(),
        reviewNotes: reason,
      },
      tx
    );

    return returnsRepository.findSaleReturnById(returnId, tx);
  });
};

// --------------------------------------------------
// CASHIER RECORDS A REFUND PAYOUT
// --------------------------------------------------

export const recordRefundPayout = async (returnId, data, actor) => {
  assertRole(actor, "CASHIER", "record customer refund payouts");
  if (!returnId) throw new AppError("Sales return ID is required.", 400);

  const amountUnits = toUnits(data.amount, 2, "refund amount");
  if (amountUnits <= 0n) {
    throw new AppError("Refund payout amount must be greater than zero.", 400);
  }

  if (["CBE", "TELEBIRR", "BANK_TRANSFER"].includes(data.method) &&
      !data.referenceNumber) {
    throw new AppError("A transaction reference is required for this refund method.", 400);
  }

  return runTransactionWithRetry(async (tx) => {
    const record = await lockSaleAndReturn(returnId, tx);
    if (record.status !== "APPROVED") {
      throw new AppError("Only approved sales returns can be refunded.", 409);
    }
    if (!isPositive(record.refundAmount, 2)) {
      throw new AppError("This approved return has no refundable amount.", 409);
    }

    const previous = await returnsRepository.findRefundsForReturn(returnId, tx);
    const paidUnits = previous.reduce(
      (sum, refund) => sum + toUnits(refund.amount, 2, "previous refund payout"),
      0n
    );
    const approvedUnits = toUnits(record.refundAmount, 2, "approved refund amount");
    const remaining = approvedUnits - paidUnits;

    if (amountUnits > remaining) {
      throw new AppError(
        `Refund payout exceeds the remaining approved amount of ETB ${fromUnits(remaining, 2)}.`,
        409
      );
    }

    await returnsRepository.createReturnRefund(
      {
        returnId,
        method: data.method,
        amount: data.amount,
        referenceNumber: data.referenceNumber,
        notes: data.notes,
        paidById: actor.id,
        paidAt: new Date(),
      },
      tx
    );

    if (amountUnits === remaining) {
      await returnsRepository.updateSaleReturnStatus(
        returnId,
        { refundStatus: "PAID" },
        tx
      );
    }

    return returnsRepository.findSaleReturnById(returnId, tx);
  });
};
