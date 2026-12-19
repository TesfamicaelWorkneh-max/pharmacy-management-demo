
// import { createHash, randomBytes } from "node:crypto";

// import * as checkoutRepository from "./checkout.repository.js";

// import {
//   convertToBaseQuantity,
//   calculateAllocationAmount,
//   calculateAllocationCost,
//   sumMoney,
//   sumCost,
//   compareDecimal,
//   decimalToScaledString,
// } from "./checkout.calculations.js";

// import AppError from "../../utils/appError.js";

// // --------------------------------------------------
// // TRANSACTION RETRY
// // --------------------------------------------------

// const runTransactionWithRetry = async (callback) => {
//   const maxAttempts = 3;

//   for (let attempt = 1; attempt <= maxAttempts; attempt++) {
//     try {
//       return await checkoutRepository.runTransaction(callback);
//     } catch (error) {
//       const isSerializationConflict =
//         error.code === "P2034" ||
//         error.code === "40001" ||
//         error.meta?.code === "40001" ||
//         error.meta?.driverAdapterError?.name ===
//           "TransactionWriteConflict" ||
//         /could not serialize access due to concurrent update/i.test(
//           error.message || ""
//         );

//       if (!isSerializationConflict || attempt === maxAttempts) {
//         throw error;
//       }
//     }
//   }
// };

// // --------------------------------------------------
// // COMMON HELPERS
// // --------------------------------------------------

// const assertActor = (actor) => {
//   if (!actor?.id || !actor?.role) {
//     throw new AppError(
//       "Authenticated user information is required.",
//       401
//     );
//   }

//   if (actor.role !== "CASHIER") {
//     throw new AppError(
//       "Only cashiers can perform checkout operations.",
//       403
//     );
//   }
// };

// const getAddisAbabaDate = () => {
//   const parts = new Intl.DateTimeFormat("en-CA", {
//     timeZone: "Africa/Addis_Ababa",
//     year: "numeric",
//     month: "2-digit",
//     day: "2-digit",
//   }).formatToParts(new Date());

//   const values = Object.fromEntries(
//     parts.map((part) => [part.type, part.value])
//   );

//   const dateString =
//     `${values.year}-${values.month}-${values.day}`;

//   return {
//     dateString,
//     date: new Date(`${dateString}T00:00:00.000Z`),
//   };
// };

// const assertAssignedCashier = (order, actor) => {
//   if (
//     order.status !== "IN_REVIEW" ||
//     order.cashierId !== actor.id ||
//     order.cashier?.id !== actor.id ||
//     order.cashier?.role !== "CASHIER" ||
//     !order.cashier?.isActive
//   ) {
//     throw new AppError(
//       "Only the active cashier assigned to an order under review can perform this operation.",
//       403
//     );
//   }
// };

// const assertOrderHasItems = (order) => {
//   if (!order.items?.length) {
//     throw new AppError(
//       "Cannot checkout an empty sales order.",
//       400
//     );
//   }
// };

// // --------------------------------------------------
// // EXACT QUANTITY HELPERS
// // --------------------------------------------------

// const toQuantityUnits = (
//   value,
//   fieldName = "quantity"
// ) => {
//   const text = String(value);

//   if (!/^\d+(?:\.\d{1,3})?$/.test(text)) {
//     throw new AppError(
//       `Invalid ${fieldName}.`,
//       409
//     );
//   }

//   const [whole, fraction = ""] = text.split(".");

//   return (
//     BigInt(whole) * 1000n +
//     BigInt(fraction.padEnd(3, "0"))
//   );
// };

// const fromQuantityUnits = (value) => {
//   const whole = value / 1000n;

//   const fraction = String(
//     value % 1000n
//   ).padStart(3, "0");

//   return `${whole}.${fraction}`;
// };

// const minimumBigInt = (first, second) =>
//   first < second ? first : second;

// const subtractQuantity = (first, second) => {
//   const result =
//     toQuantityUnits(first) -
//     toQuantityUnits(second);

//   if (result < 0n) {
//     throw new AppError(
//       "Inventory quantity cannot become negative.",
//       409
//     );
//   }

//   return fromQuantityUnits(result);
// };

// // --------------------------------------------------
// // PRODUCT AND UNIT VALIDATION
// // --------------------------------------------------

// const validateOrderItem = (item) => {
//   if (!item.product || !item.product.isActive) {
//     throw new AppError(
//       `Product "${item.productNameSnapshot}" is no longer active.`,
//       409
//     );
//   }

//   // Category must also be available for historical reporting.
//   if (
//     !item.product.category?.id ||
//     !item.product.category?.name
//   ) {
//     throw new AppError(
//       `Category information for "${item.productNameSnapshot}" is unavailable. Cannot complete checkout.`,
//       409
//     );
//   }

//   const unit = item.productUnit;

//   if (
//     !unit ||
//     unit.productId !== item.productId ||
//     !unit.isActive ||
//     !unit.isSellable
//   ) {
//     throw new AppError(
//       `The selling unit for "${item.productNameSnapshot}" is no longer valid.`,
//       409
//     );
//   }

//   if (
//     compareDecimal(
//       item.unitConversionSnapshot,
//       unit.conversionToBaseUnit,
//       6,
//       "unit conversion"
//     ) !== 0
//   ) {
//     throw new AppError(
//       `The unit conversion for "${item.productNameSnapshot}" has changed. Review the sales order before checkout.`,
//       409
//     );
//   }

//   if (
//     compareDecimal(
//       unit.conversionToBaseUnit,
//       "0",
//       6,
//       "unit conversion"
//     ) <= 0
//   ) {
//     throw new AppError(
//       "The selling unit has an invalid conversion factor.",
//       409
//     );
//   }
// };

// // --------------------------------------------------
// // FEFO STOCK ALLOCATION
// // --------------------------------------------------

// const allocateOrderItem = (item, batches) => {
//   const unit = item.productUnit;

//   let requestedBaseQuantity;

//   try {
//     requestedBaseQuantity = convertToBaseQuantity(
//       item.quantity,
//       unit.conversionToBaseUnit
//     );
//   } catch (error) {
//     throw new AppError(
//       `Invalid quantity conversion for "${item.productNameSnapshot}": ${error.message}`,
//       409
//     );
//   }

//   let remainingUnits = toQuantityUnits(
//     requestedBaseQuantity,
//     "converted base quantity"
//   );

//   const totalAvailableUnits = batches.reduce(
//     (total, batch) => {
//       return (
//         total +
//         toQuantityUnits(
//           batch.remainingQuantity,
//           "batch remaining quantity"
//         )
//       );
//     },
//     0n
//   );

//   if (totalAvailableUnits < remainingUnits) {
//     const shortage = remainingUnits - totalAvailableUnits;

//     throw new AppError(
//       `Insufficient eligible stock for "${item.productNameSnapshot}". Additional base quantity required: ${fromQuantityUnits(shortage)}.`,
//       409
//     );
//   }

//   const allocations = [];

//   for (const batch of batches) {
//     if (remainingUnits === 0n) {
//       break;
//     }

//     const availableUnits = toQuantityUnits(
//       batch.remainingQuantity,
//       "batch remaining quantity"
//     );

//     if (availableUnits <= 0n) {
//       continue;
//     }

//     const allocatedUnits = minimumBigInt(
//       remainingUnits,
//       availableUnits
//     );

//     const allocatedBaseQuantity =
//       fromQuantityUnits(allocatedUnits);

//     const unitPrice = batch.unitPrices[0];

//     if (!unitPrice) {
//       throw new AppError(
//         `Batch "${batch.batchNumber}" has no selling price configured for unit "${unit.name}". Update its batch unit price before checkout.`,
//         409
//       );
//     }

//     let lineAmount;
//     let costAmount;

//     try {
//       lineAmount = calculateAllocationAmount({
//         allocatedBaseQuantity,
//         unitConversion: unit.conversionToBaseUnit,
//         sellingPricePerSaleUnit: unitPrice.sellingPrice,
//       });

//       costAmount = calculateAllocationCost({
//         allocatedBaseQuantity,
//         unitCostPerBaseUnit: batch.purchasePrice,
//       });
//     } catch (error) {
//       throw new AppError(
//         `Could not calculate financial values for batch "${batch.batchNumber}": ${error.message}`,
//         409
//       );
//     }

//     allocations.push({
//       productBatchId: batch.id,
//       batchNumber: batch.batchNumber,

//       expiryDate: batch.expiryDate,
//       receivedAt: batch.receivedAt,

//       allocatedBaseQuantity,

//       sellingPricePerSaleUnit:
//         decimalToScaledString(
//           unitPrice.sellingPrice,
//           2,
//           "selling price"
//         ),

//       unitCostSnapshot:
//         decimalToScaledString(
//           batch.purchasePrice,
//           6,
//           "purchase cost"
//         ),

//       lineAmount,
//       costAmount,
//     });

//     remainingUnits -= allocatedUnits;
//   }

//   if (remainingUnits > 0n) {
//     throw new AppError(
//       `Insufficient eligible stock for "${item.productNameSnapshot}". Additional base quantity required: ${fromQuantityUnits(remainingUnits)}.`,
//       409
//     );
//   }

//   const lineTotal = sumMoney(
//     allocations.map((allocation) => allocation.lineAmount)
//   );

//   const costOfGoodsSold = sumCost(
//     allocations.map((allocation) => allocation.costAmount)
//   );

//   return {
//     salesOrderItemId: item.id,

//     productId: item.productId,
//     productUnitId: item.productUnitId,

//     productName: item.productNameSnapshot,
//     sku: item.skuSnapshot,

//     // Historical category information.
//     categoryId: item.product.category.id,
//     categoryName: item.product.category.name,

//     unitName: item.unitNameSnapshot,
//     unitAbbreviation: item.unitAbbreviationSnapshot,

//     quantity: decimalToScaledString(
//       item.quantity,
//       3,
//       "sales order quantity"
//     ),

//     unitConversion: decimalToScaledString(
//       unit.conversionToBaseUnit,
//       6,
//       "unit conversion"
//     ),

//     requestedBaseQuantity,

//     lineTotal,
//     costOfGoodsSold,

//     allocations,
//   };
// };

// // --------------------------------------------------
// // QUOTE FINGERPRINT
// // --------------------------------------------------

// const createQuoteFingerprint = ({
//   order,
//   items,
//   asOfDate,
// }) => {
//   const fingerprintData = {
//     salesOrderId: order.id,
//     cashierId: order.cashierId,
//     asOfDate,

//     items: items.map((item) => ({
//       salesOrderItemId: item.salesOrderItemId,

//       productId: item.productId,
//       productUnitId: item.productUnitId,

//       quantity: item.quantity,
//       unitConversion: item.unitConversion,

//       allocations: item.allocations.map((allocation) => ({
//         productBatchId: allocation.productBatchId,

//         allocatedBaseQuantity:
//           allocation.allocatedBaseQuantity,

//         sellingPricePerSaleUnit:
//           allocation.sellingPricePerSaleUnit,

//         unitCostSnapshot:
//           allocation.unitCostSnapshot,

//         lineAmount: allocation.lineAmount,
//         costAmount: allocation.costAmount,
//       })),
//     })),
//   };

//   return createHash("sha256")
//     .update(JSON.stringify(fingerprintData))
//     .digest("hex");
// };

// // --------------------------------------------------
// // QUOTATION TOTALS
// // --------------------------------------------------

// const calculateGrossProfit = (
//   totalAmount,
//   totalCost
// ) => {
//   const revenueMicros =
//     BigInt(totalAmount.replace(".", "")) * 10000n;

//   const costMicros =
//     BigInt(totalCost.replace(".", ""));

//   const difference = revenueMicros - costMicros;

//   const negative = difference < 0n;
//   const absolute = negative ? -difference : difference;

//   const whole = absolute / 1000000n;

//   const fraction = String(
//     absolute % 1000000n
//   ).padStart(6, "0");

//   return `${negative ? "-" : ""}${whole}.${fraction}`;
// };

// // --------------------------------------------------
// // QUOTATION IN EXISTING TRANSACTION
// // --------------------------------------------------

// export const getCheckoutQuoteInTransaction = async (
//   orderId,
//   actor,
//   tx,
//   dateContext = getAddisAbabaDate()
// ) => {
//   assertActor(actor);

//   if (!orderId) {
//     throw new AppError(
//       "Sales order ID is required.",
//       400
//     );
//   }

//   if (!tx) {
//     throw new AppError(
//       "A transaction client is required.",
//       500
//     );
//   }

//   const { date, dateString } = dateContext;

//   const orderLocked =
//     await checkoutRepository.lockSalesOrder(
//       orderId,
//       tx
//     );

//   if (!orderLocked) {
//     throw new AppError(
//       "Sales order not found.",
//       404
//     );
//   }

//   const order =
//     await checkoutRepository.findSalesOrderForCheckout(
//       orderId,
//       tx
//     );

//   if (!order) {
//     throw new AppError(
//       "Sales order not found.",
//       404
//     );
//   }

//   assertAssignedCashier(order, actor);
//   assertOrderHasItems(order);

//   const productIds = [
//     ...new Set(
//       order.items.map((item) => item.productId)
//     ),
//   ].sort();

//   const productsLocked =
//     await checkoutRepository.lockProducts(
//       productIds,
//       tx
//     );

//   if (!productsLocked) {
//     throw new AppError(
//       "One or more products in this order no longer exist.",
//       409
//     );
//   }

//   for (const item of order.items) {
//     validateOrderItem(item);
//   }

//   for (const productId of productIds) {
//     await checkoutRepository.lockProductBatches(
//       productId,
//       date,
//       tx
//     );
//   }

//   const quotedItems = [];

//   for (const item of order.items) {
//     const batches =
//       await checkoutRepository.findCheckoutBatchesForProduct(
//         item.productId,
//         item.productUnitId,
//         date,
//         tx
//       );

//     const quotedItem = allocateOrderItem(
//       item,
//       batches
//     );

//     quotedItems.push(quotedItem);
//   }

//   const totalAmount = sumMoney(
//     quotedItems.map((item) => item.lineTotal)
//   );

//   const totalCost = sumCost(
//     quotedItems.map((item) => item.costOfGoodsSold)
//   );

//   const grossProfit = calculateGrossProfit(
//     totalAmount,
//     totalCost
//   );

//   const quoteFingerprint = createQuoteFingerprint({
//     order,
//     items: quotedItems,
//     asOfDate: dateString,
//   });

//   return {
//     salesOrderId: order.id,
//     orderNumber: order.orderNumber,

//     status: order.status,

//     seller: {
//       id: order.seller.id,
//       username: order.seller.username,
//     },

//     cashier: {
//       id: order.cashier.id,
//       username: order.cashier.username,
//     },

//     currency: "ETB",
//     asOfDate: dateString,

//     items: quotedItems,

//     totalAmount,
//     totalCost,
//     grossProfit,

//     quoteFingerprint,
//   };
// };

// // --------------------------------------------------
// // PUBLIC CHECKOUT QUOTATION
// // --------------------------------------------------

// export const getCheckoutQuote = async (
//   orderId,
//   actor
// ) => {
//   return runTransactionWithRetry((tx) =>
//     getCheckoutQuoteInTransaction(
//       orderId,
//       actor,
//       tx
//     )
//   );
// };

// // --------------------------------------------------
// // PAYMENT VALIDATION
// // --------------------------------------------------

// const validatePaymentsForCheckout = (
//   payments,
//   quote
// ) => {
//   if (!payments.length) {
//     throw new AppError(
//       "No payments have been recorded for this sales order.",
//       409
//     );
//   }

//   const mismatchedPayment = payments.find(
//     (payment) =>
//       payment.quoteFingerprint !== quote.quoteFingerprint
//   );

//   if (mismatchedPayment) {
//     throw new AppError(
//       "One or more payments belong to an outdated checkout quotation. Review the quotation and reconcile the payments before checkout.",
//       409
//     );
//   }

//   const pendingPayments = payments.filter(
//     (payment) => payment.status === "PENDING"
//   );

//   if (pendingPayments.length > 0) {
//     throw new AppError(
//       "All pending payments must be confirmed or voided before checkout.",
//       409
//     );
//   }

//   const confirmedPayments = payments.filter(
//     (payment) => payment.status === "CONFIRMED"
//   );

//   if (!confirmedPayments.length) {
//     throw new AppError(
//       "At least one confirmed payment is required.",
//       409
//     );
//   }

//   const alreadyLinkedPayment = confirmedPayments.find(
//     (payment) => payment.saleId !== null
//   );

//   if (alreadyLinkedPayment) {
//     throw new AppError(
//       "A confirmed payment is already linked to a sale.",
//       409
//     );
//   }

//   const paidAmount = sumMoney(
//     confirmedPayments.map((payment) => payment.amount)
//   );

//   const comparison = compareDecimal(
//     paidAmount,
//     quote.totalAmount,
//     2,
//     "confirmed payment total"
//   );

//   if (comparison < 0) {
//     throw new AppError(
//       `Insufficient confirmed payment. Amount due: ${quote.totalAmount} ETB. Confirmed: ${paidAmount} ETB.`,
//       409
//     );
//   }

//   if (comparison > 0) {
//     throw new AppError(
//       `Confirmed payments exceed the checkout amount. Amount due: ${quote.totalAmount} ETB. Confirmed: ${paidAmount} ETB.`,
//       409
//     );
//   }

//   return confirmedPayments;
// };

// // --------------------------------------------------
// // SALE NUMBER
// // --------------------------------------------------

// const generateSaleNumber = (dateString) => {
//   const compactDate = dateString.replaceAll("-", "");

//   const suffix = randomBytes(4)
//     .toString("hex")
//     .toUpperCase();

//   return `SL-${compactDate}-${suffix}`;
// };

// // --------------------------------------------------
// // FINALIZE CHECKOUT
// // --------------------------------------------------

// export const finalizeCheckout = async (
//   orderId,
//   actor
// ) => {
//   assertActor(actor);

//   if (!orderId) {
//     throw new AppError(
//       "Sales order ID is required.",
//       400
//     );
//   }

//   return runTransactionWithRetry(async (tx) => {
//     // Capture the Addis Ababa business date once for this
//     // transaction attempt. All expiry checks and the quote
//     // must use this same date snapshot.

//     const checkoutDateContext = getAddisAbabaDate();

//     // 1. Recalculate the quotation inside this transaction.
//     // This also locks the order, products, and eligible batches.

//     const quote = await getCheckoutQuoteInTransaction(
//       orderId,
//       actor,
//       tx,
//       checkoutDateContext
//     );

//     // 2. Retrieve all active payments for this order.

//     const payments =
//       await checkoutRepository.findActivePaymentsForCheckout(
//         orderId,
//         tx
//       );

//     // 3. Require exact confirmed payment for this quotation.

//     const confirmedPayments =
//       validatePaymentsForCheckout(
//         payments,
//         quote
//       );

//     // 4. Create the permanent sale.

//     const sale = await checkoutRepository.createSale(
//       {
//         saleNumber: generateSaleNumber(
//           checkoutDateContext.dateString
//         ),

//         salesOrderId: orderId,

//         sellerId: quote.seller.id,
//         cashierId: actor.id,

//         totalAmount: quote.totalAmount,
//         totalCost: quote.totalCost,
//         grossProfit: quote.grossProfit,

//         soldAt: new Date(),
//       },
//       tx
//     );

//     // 5. Persist each sales order item and its allocations.

//     for (const quotedItem of quote.items) {
//       const saleItem =
//         await checkoutRepository.createSaleItem(
//           {
//             saleId: sale.id,

//             productId: quotedItem.productId,
//             productUnitId: quotedItem.productUnitId,

//             quantity: quotedItem.quantity,

//             productNameSnapshot: quotedItem.productName,
//             skuSnapshot: quotedItem.sku,

//             // Historical category snapshots for reports.
//             categoryIdSnapshot: quotedItem.categoryId,
//             categoryNameSnapshot: quotedItem.categoryName,

//             unitNameSnapshot: quotedItem.unitName,
//             unitAbbreviationSnapshot:
//               quotedItem.unitAbbreviation,

//             unitConversionSnapshot:
//               quotedItem.unitConversion,

//             lineTotal: quotedItem.lineTotal,
//             costOfGoodsSold:
//               quotedItem.costOfGoodsSold,
//           },
//           tx
//         );

//       // 6. Deduct each FEFO batch allocation.

//       for (const allocation of quotedItem.allocations) {
//         const batch =
//           await checkoutRepository.findBatchInventory(
//             allocation.productBatchId,
//             quotedItem.productId,
//             tx
//           );

//         if (!batch) {
//           throw new AppError(
//             `Batch "${allocation.batchNumber}" no longer exists.`,
//             409
//           );
//         }

//         if (batch.status !== "ACTIVE") {
//           throw new AppError(
//             `Batch "${allocation.batchNumber}" is no longer active.`,
//             409
//           );
//         }

//         if (
//           batch.expiryDate &&
//           batch.expiryDate < checkoutDateContext.date
//         ) {
//           throw new AppError(
//             `Batch "${allocation.batchNumber}" has expired and cannot be sold.`,
//             409
//           );
//         }

//         const quantityBefore =
//           decimalToScaledString(
//             batch.remainingQuantity,
//             3,
//             "batch remaining quantity"
//           );

//         const allocatedQuantity =
//           allocation.allocatedBaseQuantity;

//         if (
//           toQuantityUnits(quantityBefore) <
//           toQuantityUnits(allocatedQuantity)
//         ) {
//           throw new AppError(
//             `Insufficient stock in batch "${allocation.batchNumber}".`,
//             409
//           );
//         }

//         const quantityAfter = subtractQuantity(
//           quantityBefore,
//           allocatedQuantity
//         );

//         // Conditional inventory deduction.

//         const deduction =
//           await checkoutRepository.decrementBatchInventory(
//             {
//               productBatchId: allocation.productBatchId,
//               productId: quotedItem.productId,
//               quantity: allocatedQuantity,
//               asOfDate: checkoutDateContext.date,
//             },
//             tx
//           );

//         if (deduction.count !== 1) {
//           throw new AppError(
//             `Could not deduct stock from batch "${allocation.batchNumber}". Inventory may have changed.`,
//             409
//           );
//         }

//         // 7. Persist the immutable batch allocation.

//         const savedAllocation =
//           await checkoutRepository.createBatchAllocation(
//             {
//               saleItemId: saleItem.id,

//               productBatchId: allocation.productBatchId,
//               productId: quotedItem.productId,

//               allocatedBaseQuantity: allocatedQuantity,

//               sellingPricePerSaleUnit:
//                 allocation.sellingPricePerSaleUnit,

//               unitCostSnapshot:
//                 allocation.unitCostSnapshot,

//               lineAmount: allocation.lineAmount,
//               costAmount: allocation.costAmount,
//             },
//             tx
//           );

//         // 8. Record the inventory ledger entry.

//         await checkoutRepository.createStockMovement(
//           {
//             productId: quotedItem.productId,
//             productBatchId: allocation.productBatchId,

//             quantityDelta: `-${allocatedQuantity}`,

//             quantityBefore,
//             quantityAfter,

//             unitCostSnapshot:
//               allocation.unitCostSnapshot,

//             referenceId: savedAllocation.id,

//             notes:
//               `Sale ${sale.saleNumber}; batch ${allocation.batchNumber}.`,

//             createdById: actor.id,
//           },
//           tx
//         );
//       }
//     }

//     // 9. Link only the confirmed payments for this quotation.

//     const linkedPayments =
//       await checkoutRepository.linkConfirmedPaymentsToSale(
//         {
//           salesOrderId: orderId,
//           saleId: sale.id,
//           quoteFingerprint: quote.quoteFingerprint,
//         },
//         tx
//       );

//     if (linkedPayments.count !== confirmedPayments.length) {
//       throw new AppError(
//         "Could not link all confirmed payments to the sale. Checkout was cancelled.",
//         409
//       );
//     }

//     // 10. Convert the sales order.

//     const converted =
//       await checkoutRepository.convertSalesOrderToSale(
//         {
//           orderId,
//           cashierId: actor.id,
//           convertedAt: new Date(),
//         },
//         tx
//       );

//     if (converted.count !== 1) {
//       throw new AppError(
//         "The sales order could not be converted. Its status may have changed.",
//         409
//       );
//     }

//     // 11. Record the order event.

//     await checkoutRepository.createSalesOrderEvent(
//       {
//         orderId,
//         actorId: actor.id,

//         notes: `Converted to sale ${sale.saleNumber}.`,
//       },
//       tx
//     );

//     // 12. Return the complete sale from the same transaction.

//     const completedSale =
//       await checkoutRepository.findCompletedSaleById(
//         sale.id,
//         tx
//       );

//     if (!completedSale) {
//       throw new AppError(
//         "The sale was created but could not be retrieved.",
//         500
//       );
//     }

//     return completedSale;
//   });
// };

import { createHash, randomBytes } from "node:crypto";

import * as checkoutRepository from "./checkout.repository.js";

import {
  convertToBaseQuantity,
  calculateAllocationAmount,
  calculateAllocationCost,
  sumMoney,
  sumCost,
  compareDecimal,
  decimalToScaledString,
} from "./checkout.calculations.js";

import AppError from "../../utils/appError.js";

// --------------------------------------------------
// TRANSACTION RETRY
// --------------------------------------------------

const runTransactionWithRetry = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await checkoutRepository.runTransaction(callback);
    } catch (error) {
      const isSerializationConflict =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.meta?.code === "40001" ||
        error.meta?.driverAdapterError?.name ===
          "TransactionWriteConflict" ||
        /could not serialize access due to concurrent update/i.test(
          error.message || ""
        );

      if (!isSerializationConflict || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// NOTIFICATIONS
// --------------------------------------------------

const notifySaleCompleted = async (
  { sellerId, orderNumber, saleNumber, saleId },
  tx
) => {
  const managers = await tx.user.findMany({
    where: {
      role: "MANAGER",
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  const recipientIds = [
    ...new Set([
      sellerId,
      ...managers.map((manager) => manager.id),
    ]),
  ].filter(Boolean);

  if (!recipientIds.length) return;

  await tx.notification.createMany({
    data: recipientIds.map((recipientId) => ({
      recipientId,
      type: "SALE_COMPLETED",
      title: "Sale completed",
      message: `Sales order ${orderNumber} was successfully completed as sale ${saleNumber}.`,
      referenceId: saleId,
    })),
  });
};

// --------------------------------------------------
// COMMON HELPERS
// --------------------------------------------------

const assertActor = (actor) => {
  if (!actor?.id || !actor?.role) {
    throw new AppError(
      "Authenticated user information is required.",
      401
    );
  }

  if (actor.role !== "CASHIER") {
    throw new AppError(
      "Only cashiers can perform checkout operations.",
      403
    );
  }
};

const getAddisAbabaDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Addis_Ababa",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  const dateString =
    `${values.year}-${values.month}-${values.day}`;

  return {
    dateString,
    date: new Date(`${dateString}T00:00:00.000Z`),
  };
};

const assertAssignedCashier = (order, actor) => {
  if (
    order.status !== "IN_REVIEW" ||
    order.cashierId !== actor.id ||
    order.cashier?.id !== actor.id ||
    order.cashier?.role !== "CASHIER" ||
    !order.cashier?.isActive
  ) {
    throw new AppError(
      "Only the active cashier assigned to an order under review can perform this operation.",
      403
    );
  }
};

const assertOrderHasItems = (order) => {
  if (!order.items?.length) {
    throw new AppError(
      "Cannot checkout an empty sales order.",
      400
    );
  }
};

// --------------------------------------------------
// EXACT QUANTITY HELPERS
// --------------------------------------------------

const toQuantityUnits = (
  value,
  fieldName = "quantity"
) => {
  const text = String(value);

  if (!/^\d+(?:\.\d{1,3})?$/.test(text)) {
    throw new AppError(
      `Invalid ${fieldName}.`,
      409
    );
  }

  const [whole, fraction = ""] = text.split(".");

  return (
    BigInt(whole) * 1000n +
    BigInt(fraction.padEnd(3, "0"))
  );
};

const fromQuantityUnits = (value) => {
  const whole = value / 1000n;

  const fraction = String(
    value % 1000n
  ).padStart(3, "0");

  return `${whole}.${fraction}`;
};

const minimumBigInt = (first, second) =>
  first < second ? first : second;

const subtractQuantity = (first, second) => {
  const result =
    toQuantityUnits(first) -
    toQuantityUnits(second);

  if (result < 0n) {
    throw new AppError(
      "Inventory quantity cannot become negative.",
      409
    );
  }

  return fromQuantityUnits(result);
};

// --------------------------------------------------
// PRODUCT AND UNIT VALIDATION
// --------------------------------------------------

const validateOrderItem = (item) => {
  if (!item.product || !item.product.isActive) {
    throw new AppError(
      `Product "${item.productNameSnapshot}" is no longer active.`,
      409
    );
  }

  // Category must also be available for historical reporting.
  if (
    !item.product.category?.id ||
    !item.product.category?.name
  ) {
    throw new AppError(
      `Category information for "${item.productNameSnapshot}" is unavailable. Cannot complete checkout.`,
      409
    );
  }

  const unit = item.productUnit;

  if (
    !unit ||
    unit.productId !== item.productId ||
    !unit.isActive ||
    !unit.isSellable
  ) {
    throw new AppError(
      `The selling unit for "${item.productNameSnapshot}" is no longer valid.`,
      409
    );
  }

  if (
    compareDecimal(
      item.unitConversionSnapshot,
      unit.conversionToBaseUnit,
      6,
      "unit conversion"
    ) !== 0
  ) {
    throw new AppError(
      `The unit conversion for "${item.productNameSnapshot}" has changed. Review the sales order before checkout.`,
      409
    );
  }

  if (
    compareDecimal(
      unit.conversionToBaseUnit,
      "0",
      6,
      "unit conversion"
    ) <= 0
  ) {
    throw new AppError(
      "The selling unit has an invalid conversion factor.",
      409
    );
  }
};

// --------------------------------------------------
// FEFO STOCK ALLOCATION
// --------------------------------------------------

const allocateOrderItem = (item, batches) => {
  const unit = item.productUnit;

  let requestedBaseQuantity;

  try {
    requestedBaseQuantity = convertToBaseQuantity(
      item.quantity,
      unit.conversionToBaseUnit
    );
  } catch (error) {
    throw new AppError(
      `Invalid quantity conversion for "${item.productNameSnapshot}": ${error.message}`,
      409
    );
  }

  let remainingUnits = toQuantityUnits(
    requestedBaseQuantity,
    "converted base quantity"
  );

  const totalAvailableUnits = batches.reduce(
    (total, batch) => {
      return (
        total +
        toQuantityUnits(
          batch.remainingQuantity,
          "batch remaining quantity"
        )
      );
    },
    0n
  );

  if (totalAvailableUnits < remainingUnits) {
    const shortage = remainingUnits - totalAvailableUnits;

    throw new AppError(
      `Insufficient eligible stock for "${item.productNameSnapshot}". Additional base quantity required: ${fromQuantityUnits(shortage)}.`,
      409
    );
  }

  const allocations = [];

  for (const batch of batches) {
    if (remainingUnits === 0n) {
      break;
    }

    const availableUnits = toQuantityUnits(
      batch.remainingQuantity,
      "batch remaining quantity"
    );

    if (availableUnits <= 0n) {
      continue;
    }

    const allocatedUnits = minimumBigInt(
      remainingUnits,
      availableUnits
    );

    const allocatedBaseQuantity =
      fromQuantityUnits(allocatedUnits);

    const unitPrice = batch.unitPrices[0];

    if (!unitPrice) {
      throw new AppError(
        `Batch "${batch.batchNumber}" has no selling price configured for unit "${unit.name}". Update its batch unit price before checkout.`,
        409
      );
    }

    let lineAmount;
    let costAmount;

    try {
      lineAmount = calculateAllocationAmount({
        allocatedBaseQuantity,
        unitConversion: unit.conversionToBaseUnit,
        sellingPricePerSaleUnit: unitPrice.sellingPrice,
      });

      costAmount = calculateAllocationCost({
        allocatedBaseQuantity,
        unitCostPerBaseUnit: batch.purchasePrice,
      });
    } catch (error) {
      throw new AppError(
        `Could not calculate financial values for batch "${batch.batchNumber}": ${error.message}`,
        409
      );
    }

    allocations.push({
      productBatchId: batch.id,
      batchNumber: batch.batchNumber,

      expiryDate: batch.expiryDate,
      receivedAt: batch.receivedAt,

      allocatedBaseQuantity,

      sellingPricePerSaleUnit:
        decimalToScaledString(
          unitPrice.sellingPrice,
          2,
          "selling price"
        ),

      unitCostSnapshot:
        decimalToScaledString(
          batch.purchasePrice,
          6,
          "purchase cost"
        ),

      lineAmount,
      costAmount,
    });

    remainingUnits -= allocatedUnits;
  }

  if (remainingUnits > 0n) {
    throw new AppError(
      `Insufficient eligible stock for "${item.productNameSnapshot}". Additional base quantity required: ${fromQuantityUnits(remainingUnits)}.`,
      409
    );
  }

  const lineTotal = sumMoney(
    allocations.map((allocation) => allocation.lineAmount)
  );

  const costOfGoodsSold = sumCost(
    allocations.map((allocation) => allocation.costAmount)
  );

  return {
    salesOrderItemId: item.id,

    productId: item.productId,
    productUnitId: item.productUnitId,

    productName: item.productNameSnapshot,
    sku: item.skuSnapshot,

    // Historical category information.
    categoryId: item.product.category.id,
    categoryName: item.product.category.name,

    unitName: item.unitNameSnapshot,
    unitAbbreviation: item.unitAbbreviationSnapshot,

    quantity: decimalToScaledString(
      item.quantity,
      3,
      "sales order quantity"
    ),

    unitConversion: decimalToScaledString(
      unit.conversionToBaseUnit,
      6,
      "unit conversion"
    ),

    requestedBaseQuantity,

    lineTotal,
    costOfGoodsSold,

    allocations,
  };
};

// --------------------------------------------------
// QUOTE FINGERPRINT
// --------------------------------------------------

const createQuoteFingerprint = ({
  order,
  items,
  asOfDate,
}) => {
  const fingerprintData = {
    salesOrderId: order.id,
    cashierId: order.cashierId,
    asOfDate,

    items: items.map((item) => ({
      salesOrderItemId: item.salesOrderItemId,

      productId: item.productId,
      productUnitId: item.productUnitId,

      quantity: item.quantity,
      unitConversion: item.unitConversion,

      allocations: item.allocations.map((allocation) => ({
        productBatchId: allocation.productBatchId,

        allocatedBaseQuantity:
          allocation.allocatedBaseQuantity,

        sellingPricePerSaleUnit:
          allocation.sellingPricePerSaleUnit,

        unitCostSnapshot:
          allocation.unitCostSnapshot,

        lineAmount: allocation.lineAmount,
        costAmount: allocation.costAmount,
      })),
    })),
  };

  return createHash("sha256")
    .update(JSON.stringify(fingerprintData))
    .digest("hex");
};

// --------------------------------------------------
// QUOTATION TOTALS
// --------------------------------------------------

const calculateGrossProfit = (
  totalAmount,
  totalCost
) => {
  const revenueMicros =
    BigInt(totalAmount.replace(".", "")) * 10000n;

  const costMicros =
    BigInt(totalCost.replace(".", ""));

  const difference = revenueMicros - costMicros;

  const negative = difference < 0n;
  const absolute = negative ? -difference : difference;

  const whole = absolute / 1000000n;

  const fraction = String(
    absolute % 1000000n
  ).padStart(6, "0");

  return `${negative ? "-" : ""}${whole}.${fraction}`;
};

// --------------------------------------------------
// QUOTATION IN EXISTING TRANSACTION
// --------------------------------------------------

export const getCheckoutQuoteInTransaction = async (
  orderId,
  actor,
  tx,
  dateContext = getAddisAbabaDate()
) => {
  assertActor(actor);

  if (!orderId) {
    throw new AppError(
      "Sales order ID is required.",
      400
    );
  }

  if (!tx) {
    throw new AppError(
      "A transaction client is required.",
      500
    );
  }

  const { date, dateString } = dateContext;

  const orderLocked =
    await checkoutRepository.lockSalesOrder(
      orderId,
      tx
    );

  if (!orderLocked) {
    throw new AppError(
      "Sales order not found.",
      404
    );
  }

  const order =
    await checkoutRepository.findSalesOrderForCheckout(
      orderId,
      tx
    );

  if (!order) {
    throw new AppError(
      "Sales order not found.",
      404
    );
  }

  assertAssignedCashier(order, actor);
  assertOrderHasItems(order);

  const productIds = [
    ...new Set(
      order.items.map((item) => item.productId)
    ),
  ].sort();

  const productsLocked =
    await checkoutRepository.lockProducts(
      productIds,
      tx
    );

  if (!productsLocked) {
    throw new AppError(
      "One or more products in this order no longer exist.",
      409
    );
  }

  for (const item of order.items) {
    validateOrderItem(item);
  }

  for (const productId of productIds) {
    await checkoutRepository.lockProductBatches(
      productId,
      date,
      tx
    );
  }

  const quotedItems = [];

  for (const item of order.items) {
    const batches =
      await checkoutRepository.findCheckoutBatchesForProduct(
        item.productId,
        item.productUnitId,
        date,
        tx
      );

    const quotedItem = allocateOrderItem(
      item,
      batches
    );

    quotedItems.push(quotedItem);
  }

  const totalAmount = sumMoney(
    quotedItems.map((item) => item.lineTotal)
  );

  const totalCost = sumCost(
    quotedItems.map((item) => item.costOfGoodsSold)
  );

  const grossProfit = calculateGrossProfit(
    totalAmount,
    totalCost
  );

  const quoteFingerprint = createQuoteFingerprint({
    order,
    items: quotedItems,
    asOfDate: dateString,
  });

  return {
    salesOrderId: order.id,
    orderNumber: order.orderNumber,

    status: order.status,

    seller: {
      id: order.seller.id,
      username: order.seller.username,
    },

    cashier: {
      id: order.cashier.id,
      username: order.cashier.username,
    },

    currency: "ETB",
    asOfDate: dateString,

    items: quotedItems,

    totalAmount,
    totalCost,
    grossProfit,

    quoteFingerprint,
  };
};

// --------------------------------------------------
// PUBLIC CHECKOUT QUOTATION
// --------------------------------------------------

export const getCheckoutQuote = async (
  orderId,
  actor
) => {
  return runTransactionWithRetry((tx) =>
    getCheckoutQuoteInTransaction(
      orderId,
      actor,
      tx
    )
  );
};

// --------------------------------------------------
// PAYMENT VALIDATION
// --------------------------------------------------

const validatePaymentsForCheckout = (
  payments,
  quote
) => {
  if (!payments.length) {
    throw new AppError(
      "No payments have been recorded for this sales order.",
      409
    );
  }

  const mismatchedPayment = payments.find(
    (payment) =>
      payment.quoteFingerprint !== quote.quoteFingerprint
  );

  if (mismatchedPayment) {
    throw new AppError(
      "One or more payments belong to an outdated checkout quotation. Review the quotation and reconcile the payments before checkout.",
      409
    );
  }

  const pendingPayments = payments.filter(
    (payment) => payment.status === "PENDING"
  );

  if (pendingPayments.length > 0) {
    throw new AppError(
      "All pending payments must be confirmed or voided before checkout.",
      409
    );
  }

  const confirmedPayments = payments.filter(
    (payment) => payment.status === "CONFIRMED"
  );

  if (!confirmedPayments.length) {
    throw new AppError(
      "At least one confirmed payment is required.",
      409
    );
  }

  const alreadyLinkedPayment = confirmedPayments.find(
    (payment) => payment.saleId !== null
  );

  if (alreadyLinkedPayment) {
    throw new AppError(
      "A confirmed payment is already linked to a sale.",
      409
    );
  }

  const paidAmount = sumMoney(
    confirmedPayments.map((payment) => payment.amount)
  );

  const comparison = compareDecimal(
    paidAmount,
    quote.totalAmount,
    2,
    "confirmed payment total"
  );

  if (comparison < 0) {
    throw new AppError(
      `Insufficient confirmed payment. Amount due: ${quote.totalAmount} ETB. Confirmed: ${paidAmount} ETB.`,
      409
    );
  }

  if (comparison > 0) {
    throw new AppError(
      `Confirmed payments exceed the checkout amount. Amount due: ${quote.totalAmount} ETB. Confirmed: ${paidAmount} ETB.`,
      409
    );
  }

  return confirmedPayments;
};

// --------------------------------------------------
// SALE NUMBER
// --------------------------------------------------

const generateSaleNumber = (dateString) => {
  const compactDate = dateString.replaceAll("-", "");

  const suffix = randomBytes(4)
    .toString("hex")
    .toUpperCase();

  return `SL-${compactDate}-${suffix}`;
};

// --------------------------------------------------
// FINALIZE CHECKOUT
// --------------------------------------------------

export const finalizeCheckout = async (
  orderId,
  actor
) => {
  assertActor(actor);

  if (!orderId) {
    throw new AppError(
      "Sales order ID is required.",
      400
    );
  }

  return runTransactionWithRetry(async (tx) => {
    // Capture the Addis Ababa business date once for this
    // transaction attempt. All expiry checks and the quote
    // must use this same date snapshot.

    const checkoutDateContext = getAddisAbabaDate();

    // 1. Recalculate the quotation inside this transaction.
    // This also locks the order, products, and eligible batches.

    const quote = await getCheckoutQuoteInTransaction(
      orderId,
      actor,
      tx,
      checkoutDateContext
    );

    // 2. Retrieve all active payments for this order.

    const payments =
      await checkoutRepository.findActivePaymentsForCheckout(
        orderId,
        tx
      );

    // 3. Require exact confirmed payment for this quotation.

    const confirmedPayments =
      validatePaymentsForCheckout(
        payments,
        quote
      );

    // 4. Create the permanent sale.

    const sale = await checkoutRepository.createSale(
      {
        saleNumber: generateSaleNumber(
          checkoutDateContext.dateString
        ),

        salesOrderId: orderId,

        sellerId: quote.seller.id,
        cashierId: actor.id,

        totalAmount: quote.totalAmount,
        totalCost: quote.totalCost,
        grossProfit: quote.grossProfit,

        soldAt: new Date(),
      },
      tx
    );

    // 5. Persist each sales order item and its allocations.

    for (const quotedItem of quote.items) {
      const saleItem =
        await checkoutRepository.createSaleItem(
          {
            saleId: sale.id,

            productId: quotedItem.productId,
            productUnitId: quotedItem.productUnitId,

            quantity: quotedItem.quantity,

            productNameSnapshot: quotedItem.productName,
            skuSnapshot: quotedItem.sku,

            // Historical category snapshots for reports.
            categoryIdSnapshot: quotedItem.categoryId,
            categoryNameSnapshot: quotedItem.categoryName,

            unitNameSnapshot: quotedItem.unitName,
            unitAbbreviationSnapshot:
              quotedItem.unitAbbreviation,

            unitConversionSnapshot:
              quotedItem.unitConversion,

            lineTotal: quotedItem.lineTotal,
            costOfGoodsSold:
              quotedItem.costOfGoodsSold,
          },
          tx
        );

      // 6. Deduct each FEFO batch allocation.

      for (const allocation of quotedItem.allocations) {
        const batch =
          await checkoutRepository.findBatchInventory(
            allocation.productBatchId,
            quotedItem.productId,
            tx
          );

        if (!batch) {
          throw new AppError(
            `Batch "${allocation.batchNumber}" no longer exists.`,
            409
          );
        }

        if (batch.status !== "ACTIVE") {
          throw new AppError(
            `Batch "${allocation.batchNumber}" is no longer active.`,
            409
          );
        }

        if (
          batch.expiryDate &&
          batch.expiryDate < checkoutDateContext.date
        ) {
          throw new AppError(
            `Batch "${allocation.batchNumber}" has expired and cannot be sold.`,
            409
          );
        }

        const quantityBefore =
          decimalToScaledString(
            batch.remainingQuantity,
            3,
            "batch remaining quantity"
          );

        const allocatedQuantity =
          allocation.allocatedBaseQuantity;

        if (
          toQuantityUnits(quantityBefore) <
          toQuantityUnits(allocatedQuantity)
        ) {
          throw new AppError(
            `Insufficient stock in batch "${allocation.batchNumber}".`,
            409
          );
        }

        const quantityAfter = subtractQuantity(
          quantityBefore,
          allocatedQuantity
        );

        // Conditional inventory deduction.

        const deduction =
          await checkoutRepository.decrementBatchInventory(
            {
              productBatchId: allocation.productBatchId,
              productId: quotedItem.productId,
              quantity: allocatedQuantity,
              asOfDate: checkoutDateContext.date,
            },
            tx
          );

        if (deduction.count !== 1) {
          throw new AppError(
            `Could not deduct stock from batch "${allocation.batchNumber}". Inventory may have changed.`,
            409
          );
        }

        // 7. Persist the immutable batch allocation.

        const savedAllocation =
          await checkoutRepository.createBatchAllocation(
            {
              saleItemId: saleItem.id,

              productBatchId: allocation.productBatchId,
              productId: quotedItem.productId,

              allocatedBaseQuantity: allocatedQuantity,

              sellingPricePerSaleUnit:
                allocation.sellingPricePerSaleUnit,

              unitCostSnapshot:
                allocation.unitCostSnapshot,

              lineAmount: allocation.lineAmount,
              costAmount: allocation.costAmount,
            },
            tx
          );

        // 8. Record the inventory ledger entry.

        await checkoutRepository.createStockMovement(
          {
            productId: quotedItem.productId,
            productBatchId: allocation.productBatchId,

            quantityDelta: `-${allocatedQuantity}`,

            quantityBefore,
            quantityAfter,

            unitCostSnapshot:
              allocation.unitCostSnapshot,

            referenceId: savedAllocation.id,

            notes:
              `Sale ${sale.saleNumber}; batch ${allocation.batchNumber}.`,

            createdById: actor.id,
          },
          tx
        );
      }
    }

    // 9. Link only the confirmed payments for this quotation.

    const linkedPayments =
      await checkoutRepository.linkConfirmedPaymentsToSale(
        {
          salesOrderId: orderId,
          saleId: sale.id,
          quoteFingerprint: quote.quoteFingerprint,
        },
        tx
      );

    if (linkedPayments.count !== confirmedPayments.length) {
      throw new AppError(
        "Could not link all confirmed payments to the sale. Checkout was cancelled.",
        409
      );
    }

    // 10. Convert the sales order.

    const converted =
      await checkoutRepository.convertSalesOrderToSale(
        {
          orderId,
          cashierId: actor.id,
          convertedAt: new Date(),
        },
        tx
      );

    if (converted.count !== 1) {
      throw new AppError(
        "The sales order could not be converted. Its status may have changed.",
        409
      );
    }

    // 11. Record the order event.

    await checkoutRepository.createSalesOrderEvent(
      {
        orderId,
        actorId: actor.id,

        notes: `Converted to sale ${sale.saleNumber}.`,
      },
      tx
    );

    // 12. Notify the seller and all active managers.
    // This notification is part of the checkout transaction.

    await notifySaleCompleted(
      {
        sellerId: quote.seller.id,
        orderNumber: quote.orderNumber,
        saleNumber: sale.saleNumber,
        saleId: sale.id,
      },
      tx
    );

    // 13. Return the complete sale from the same transaction.

    const completedSale =
      await checkoutRepository.findCompletedSaleById(
        sale.id,
        tx
      );

    if (!completedSale) {
      throw new AppError(
        "The sale was created but could not be retrieved.",
        500
      );
    }

    return completedSale;
  });
};
