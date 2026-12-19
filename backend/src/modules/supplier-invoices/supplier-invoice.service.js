
// import { randomBytes } from "node:crypto";

// import * as repository from "./supplier-invoice.repository.js";
// import AppError from "../../utils/appError.js";

// // ==================================================
// // CONSTANTS
// // ==================================================

// const ADDIS_TIME_ZONE = "Africa/Addis_Ababa";

// const INVOICE_STATUS = {
//   OPEN: "OPEN",
//   FINALIZED: "FINALIZED",
//   VOIDED: "VOIDED",
// };

// const PAYMENT_METHODS = [
//   "CASH",
//   "CBE",
//   "TELEBIRR",
//   "BANK_TRANSFER",
// ];

// // ==================================================
// // AUTHORIZATION
// // ==================================================

// const assertManager = (actor) => {
//   if (!actor?.id || actor.role !== "MANAGER") {
//     throw new AppError(
//       "You are not authorized to perform this action.",
//       actor?.id ? 403 : 401
//     );
//   }
// };

// // ==================================================
// // EXACT DECIMAL HELPERS
// // All calculations use integer cents (BigInt).
// // ==================================================

// const toCents = (value) => {
//   if (value === null || value === undefined) {
//     return 0n;
//   }

//   const normalized = value.toString().trim();

//   if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
//     throw new AppError("Invalid financial amount.", 400);
//   }

//   const [whole, fraction = ""] = normalized.split(".");

//   return (
//     BigInt(whole) * 100n +
//     BigInt(fraction.padEnd(2, "0"))
//   );
// };

// const fromCents = (value) => {
//   const negative = value < 0n;
//   const absolute = negative ? -value : value;

//   const whole = absolute / 100n;
//   const fraction = (absolute % 100n)
//     .toString()
//     .padStart(2, "0");

//   return `${negative ? "-" : ""}${whole}.${fraction}`;
// };

// // ==================================================
// // DATE HELPERS
// // ==================================================

// const getAddisDate = () => {
//   const parts = new Intl.DateTimeFormat("en-CA", {
//     timeZone: ADDIS_TIME_ZONE,
//     year: "numeric",
//     month: "2-digit",
//     day: "2-digit",
//   }).formatToParts(new Date());

//   const values = Object.fromEntries(
//     parts.map((part) => [part.type, part.value])
//   );

//   return `${values.year}${values.month}${values.day}`;
// };

// const assertValidDate = (value, fieldName) => {
//   if (value === undefined || value === null) return;

//   if (
//     !(value instanceof Date) ||
//     Number.isNaN(value.getTime())
//   ) {
//     throw new AppError(`Invalid ${fieldName}.`, 400);
//   };
// };

// const assertValidDateRange = (invoiceDate, dueDate) => {
//   if (
//     invoiceDate &&
//     dueDate &&
//     dueDate < invoiceDate
//   ) {
//     throw new AppError(
//       "Due date cannot be earlier than invoice date.",
//       400
//     );
//   }
// };

// // ==================================================
// // INVOICE NUMBER
// // ==================================================

// const generateInvoiceNumber = () => {
//   const date = getAddisDate();

//   const random = randomBytes(6)
//     .toString("hex")
//     .toUpperCase();

//   return `SI-${date}-${random}`;
// };

// // ==================================================
// // NORMALIZATION
// // ==================================================

// const normalizeSupplierInvoiceNumber = (value) => {
//   if (value === undefined || value === null) {
//     return null;
//   }

//   if (typeof value !== "string") {
//     throw new AppError(
//       "Supplier invoice number must be text.",
//       400
//     );
//   }

//   const normalized = value.trim();

//   return normalized || null;
// };

// // ==================================================
// // INVOICE CALCULATIONS
// // ==================================================

// const calculateInvoiceTotal = ({
//   productPurchaseTotal,
//   vatAmount,
//   transportationCost,
//   otherCharges,
//   discountAmount,
// }) => {
//   const subtotal =
//     toCents(productPurchaseTotal) +
//     toCents(vatAmount) +
//     toCents(transportationCost) +
//     toCents(otherCharges);

//   const discount = toCents(discountAmount);

//   if (discount > subtotal) {
//     throw new AppError(
//       "Invoice discount cannot exceed the invoice amount before discount.",
//       400
//     );
//   }

//   return fromCents(subtotal - discount);
// };

// const getInvoiceTotals = (invoice, productPurchaseTotal) => {
//   return {
//     productPurchaseTotal: fromCents(
//       toCents(productPurchaseTotal)
//     ),

//     invoiceTotal: calculateInvoiceTotal({
//       productPurchaseTotal,
//       vatAmount: invoice.vatAmount,
//       transportationCost: invoice.transportationCost,
//       otherCharges: invoice.otherCharges,
//       discountAmount: invoice.discountAmount,
//     }),
//   };
// };

// // ==================================================
// // PAYMENT SUMMARY
// // Repository returns totalPaid, not paidAmount.
// // ==================================================

// const getPaymentSummary = async (invoiceId, db) => {
//   const summary =
//     await repository.getSupplierInvoicePaymentSummary(
//       invoiceId,
//       db
//     );

//   return {
//     paidAmount: summary?.totalPaid ?? "0.00",
//     paymentCount: Number(summary?.paymentCount ?? 0),
//   };
// };

// const buildPaymentSummary = (invoiceTotal, paymentSummary) => {
//   const total = toCents(invoiceTotal);
//   const paid = toCents(paymentSummary.paidAmount);

//   const outstanding = total - paid;

//   let paymentStatus = "UNPAID";

//   if (paid > 0n && outstanding > 0n) {
//     paymentStatus = "PARTIALLY_PAID";
//   } else if (total > 0n && paid >= total) {
//     paymentStatus = "PAID";
//   }

//   return {
//     invoiceTotal: fromCents(total),
//     paidAmount: fromCents(paid),
//     outstandingAmount: fromCents(
//       outstanding > 0n ? outstanding : 0n
//     ),
//     paymentStatus,
//     paymentCount: paymentSummary.paymentCount,
//   };
// };

// // ==================================================
// // INVOICE ASSERTIONS
// // ==================================================

// const assertInvoiceExists = async (invoiceId, db) => {
//   const invoice =
//     await repository.findSupplierInvoiceById(invoiceId, db);

//   if (!invoice) {
//     throw new AppError("Supplier invoice not found.", 404);
//   }

//   return invoice;
// };

// const assertInvoiceOpen = (invoice) => {
//   if (invoice.status !== INVOICE_STATUS.OPEN) {
//     throw new AppError(
//       "Only open supplier invoices can be modified.",
//       409
//     );
//   }
// };

// const assertInvoiceFinalized = (invoice) => {
//   if (invoice.status !== INVOICE_STATUS.FINALIZED) {
//     throw new AppError(
//       "Only finalized supplier invoices can receive payments.",
//       409
//     );
//   }
// };

// const assertSupplierReferenceAvailable = async ({
//   supplierId,
//   supplierInvoiceNumber,
//   currentInvoiceId,
//   db,
// }) => {
//   const normalized =
//     normalizeSupplierInvoiceNumber(supplierInvoiceNumber);

//   if (!normalized) return;

//   const existing =
//     await repository.findSupplierInvoiceBySupplierReference(
//       supplierId,
//       normalized,
//       db
//     );

//   if (existing && existing.id !== currentInvoiceId) {
//     throw new AppError(
//       "This supplier invoice number is already registered for this supplier.",
//       409
//     );
//   }
// };

// // ==================================================
// // PAYMENT BALANCE VALIDATION
// // ==================================================

// const assertPaymentDoesNotExceedBalance = (
//   invoiceTotal,
//   paidAmount,
//   newPayment
// ) => {
//   const outstanding =
//     toCents(invoiceTotal) - toCents(paidAmount);

//   const payment = toCents(newPayment);

//   if (payment <= 0n) {
//     throw new AppError(
//       "Payment amount must be greater than zero.",
//       400
//     );
//   }

//   if (outstanding <= 0n) {
//     throw new AppError(
//       "This supplier invoice has already been fully paid.",
//       409
//     );
//   }

//   if (payment > outstanding) {
//     throw new AppError(
//       `Payment exceeds the outstanding balance of ${fromCents(outstanding)} ETB.`,
//       400
//     );
//   }
// };

// // ==================================================
// // RECALCULATE INVOICE FROM ATTACHED RECEIPTS
// // ==================================================

// const recalculateInvoiceTotals = async (invoice, db) => {
//   const productPurchaseTotal =
//     await repository.getInvoiceReceiptPurchaseTotal(
//       invoice.id,
//       db
//     );

//   const totals = getInvoiceTotals(
//     invoice,
//     productPurchaseTotal ?? "0.00"
//   );

//   return repository.updateSupplierInvoice(
//     invoice.id,
//     totals,
//     db
//   );
// };
// // ==================================================
// // REFRESH OPEN SUPPLIER INVOICE TOTALS
// // ==================================================

// export const refreshSupplierInvoiceTotals = async (
//   invoiceId,
//   actor
// ) => {
//   assertManager(actor);

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     assertInvoiceOpen(invoice);

//     const paymentSummary =
//       await getPaymentSummary(invoiceId, tx);

//     if (paymentSummary.paymentCount > 0) {
//       throw new AppError(
//         "Invoice totals cannot be refreshed after payments have been recorded.",
//         409
//       );
//     }

//     const updated = await recalculateInvoiceTotals(
//       invoice,
//       tx
//     );

//     return {
//       ...updated,
//       paymentSummary: buildPaymentSummary(
//         updated.invoiceTotal,
//         paymentSummary
//       ),
//     };
//   });
// };


// // ==================================================
// // REOPEN FINALIZED SUPPLIER INVOICE
// // MANAGER must provide a reason.
// // Existing payment records are preserved.
// // ==================================================

// export const reopenSupplierInvoice = async (
//   invoiceId,
//   reason,
//   actor
// ) => {
//   assertManager(actor);

//   if (
//     typeof reason !== "string" ||
//     reason.trim().length < 5
//   ) {
//     throw new AppError(
//       "Please provide a reason of at least 5 characters for reopening this invoice.",
//       400
//     );
//   }

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     if (invoice.status !== INVOICE_STATUS.FINALIZED) {
//       throw new AppError(
//         "Only finalized supplier invoices can be reopened.",
//         409
//       );
//     }

//     const paymentSummary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     const reopenedAt = new Date().toISOString();

//     const auditEntry =
//       `[INVOICE REOPENED] ${reopenedAt} | ` +
//       `Manager ID: ${actor.id} | ` +
//       `Reason: ${reason.trim()}`;

//     const updatedNotes = invoice.notes
//       ? `${invoice.notes}\n${auditEntry}`
//       : auditEntry;

//     const reopened =
//       await repository.updateSupplierInvoice(
//         invoiceId,
//         {
//           status: INVOICE_STATUS.OPEN,
//           notes: updatedNotes,
//         },
//         tx
//       );

//     return {
//       ...reopened,
//       paymentSummary: buildPaymentSummary(
//         reopened.invoiceTotal,
//         paymentSummary
//       ),
//     };
//   });
// };

// // ==================================================
// // CREATE SUPPLIER INVOICE
// // ==================================================

// export const createSupplierInvoice = async (data, actor) => {
//   assertManager(actor);

//   assertValidDate(data.invoiceDate, "invoice date");
//   assertValidDate(data.dueDate, "due date");

//   assertValidDateRange(
//     data.invoiceDate,
//     data.dueDate
//   );

//   try {
//     return await repository.runTransaction(async (tx) => {
//       const supplier =
//         await repository.findSupplierById(
//           data.supplierId,
//           tx
//         );

//       if (!supplier) {
//         throw new AppError("Supplier not found.", 404);
//       }

//       if (!supplier.isActive) {
//         throw new AppError(
//           "Cannot create an invoice for an inactive supplier.",
//           400
//         );
//       }

//       const supplierInvoiceNumber =
//         normalizeSupplierInvoiceNumber(
//           data.supplierInvoiceNumber
//         );

//       await assertSupplierReferenceAvailable({
//         supplierId: supplier.id,
//         supplierInvoiceNumber,
//         db: tx,
//       });

//       const invoiceData = {
//         invoiceNumber: generateInvoiceNumber(),
//         supplierId: supplier.id,
//         supplierName: supplier.name,
//         supplierInvoiceNumber,

//         invoiceDate: data.invoiceDate ?? null,
//         dueDate: data.dueDate ?? null,

//         status: INVOICE_STATUS.OPEN,

//         productPurchaseTotal: "0.00",

//         vatAmount: data.vatAmount ?? "0.00",
//         transportationCost:
//           data.transportationCost ?? "0.00",
//         otherCharges: data.otherCharges ?? "0.00",
//         discountAmount: data.discountAmount ?? "0.00",

//         invoiceTotal: "0.00",

//         notes: data.notes ?? null,
//       };

//       // Draft invoices can exist before receipts are attached.
//       // Discount validation is deferred until the actual
//       // product purchase total is available.
//       const provisionalSubtotal =
//         toCents(invoiceData.vatAmount) +
//         toCents(invoiceData.transportationCost) +
//         toCents(invoiceData.otherCharges);

//       const discount = toCents(
//         invoiceData.discountAmount
//       );

//       invoiceData.invoiceTotal =
//         provisionalSubtotal >= discount
//           ? fromCents(provisionalSubtotal - discount)
//           : "0.00";

//       return repository.createSupplierInvoice(
//         invoiceData,
//         tx
//       );
//     });
//   } catch (error) {
//     // The database composite unique constraint is the final
//     // protection against concurrent duplicate supplier references.
//     if (
//       error?.code === "P2002" &&
//       data.supplierInvoiceNumber
//     ) {
//       throw new AppError(
//         "This supplier invoice number is already registered for this supplier.",
//         409
//       );
//     }

//     throw error;
//   }
// };

// // ==================================================
// // GET ALL SUPPLIER INVOICES
// // ==================================================

// export const getSupplierInvoices = async (query, actor) => {
//   assertManager(actor);

//   const page = Number(query.page ?? 1);
//   const limit = Number(query.limit ?? 20);

//   const result =
//     await repository.findAllSupplierInvoices({
//       supplierId: query.supplierId,
//       status: query.status,
//       search: query.search,
//       skip: (page - 1) * limit,
//       take: limit,
//     });

//   const total = Number(result.total ?? 0);

//   const invoices = await Promise.all(
//     result.invoices.map(async (invoice) => {
//       const paymentSummary =
//         await getPaymentSummary(invoice.id);

//       return {
//         ...invoice,
//         paymentSummary: buildPaymentSummary(
//           invoice.invoiceTotal,
//           paymentSummary
//         ),
//       };
//     })
//   );

//   return {
//     invoices,
//     pagination: {
//       page,
//       limit,
//       total,
//       totalPages: Math.ceil(total / limit),
//     },
//   };
// };

// // ==================================================
// // GET SINGLE SUPPLIER INVOICE
// // ==================================================

// export const getSupplierInvoice = async (
//   invoiceId,
//   actor
// ) => {
//   assertManager(actor);

//   const invoice = await assertInvoiceExists(invoiceId);

//   const paymentSummary =
//     await getPaymentSummary(invoiceId);

//   return {
//     ...invoice,
//     paymentSummary: buildPaymentSummary(
//       invoice.invoiceTotal,
//       paymentSummary
//     ),
//   };
// };

// // ==================================================
// // UPDATE SUPPLIER INVOICE
// // ==================================================

// export const updateSupplierInvoice = async (
//   invoiceId,
//   data,
//   actor
// ) => {
//   assertManager(actor);

//   assertValidDate(data.invoiceDate, "invoice date");
//   assertValidDate(data.dueDate, "due date");

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     assertInvoiceOpen(invoice);

//     const nextInvoiceDate =
//       data.invoiceDate !== undefined
//         ? data.invoiceDate
//         : invoice.invoiceDate;

//     const nextDueDate =
//       data.dueDate !== undefined
//         ? data.dueDate
//         : invoice.dueDate;

//     assertValidDateRange(
//       nextInvoiceDate,
//       nextDueDate
//     );

//     const paymentSummary =
//       await getPaymentSummary(invoiceId, tx);

//     const financialFields = [
//       "vatAmount",
//       "transportationCost",
//       "otherCharges",
//       "discountAmount",
//     ];

//     const changingFinancialFields =
//       financialFields.some(
//         (field) => data[field] !== undefined
//       );

//     if (
//       changingFinancialFields &&
//       paymentSummary.paymentCount > 0
//     ) {
//       throw new AppError(
//         "Invoice charges cannot be changed after payments have been recorded.",
//         409
//       );
//     }

//     const nextSupplierInvoiceNumber =
//       data.supplierInvoiceNumber !== undefined
//         ? normalizeSupplierInvoiceNumber(
//             data.supplierInvoiceNumber
//           )
//         : invoice.supplierInvoiceNumber;

//     await assertSupplierReferenceAvailable({
//       supplierId: invoice.supplierId,
//       supplierInvoiceNumber: nextSupplierInvoiceNumber,
//       currentInvoiceId: invoiceId,
//       db: tx,
//     });

//     const updatedFields = {
//       ...(data.supplierInvoiceNumber !== undefined && {
//         supplierInvoiceNumber: nextSupplierInvoiceNumber,
//       }),

//       ...(data.invoiceDate !== undefined && {
//         invoiceDate: data.invoiceDate,
//       }),

//       ...(data.dueDate !== undefined && {
//         dueDate: data.dueDate,
//       }),

//       ...(data.vatAmount !== undefined && {
//         vatAmount: data.vatAmount,
//       }),

//       ...(data.transportationCost !== undefined && {
//         transportationCost: data.transportationCost,
//       }),

//       ...(data.otherCharges !== undefined && {
//         otherCharges: data.otherCharges,
//       }),

//       ...(data.discountAmount !== undefined && {
//         discountAmount: data.discountAmount,
//       }),

//       ...(data.notes !== undefined && {
//         notes: data.notes,
//       }),
//     };

//     const nextInvoice = {
//       ...invoice,
//       ...updatedFields,
//     };

//     const totals = getInvoiceTotals(
//       nextInvoice,
//       invoice.productPurchaseTotal
//     );

//     const updated =
//       await repository.updateSupplierInvoice(
//         invoiceId,
//         {
//           ...updatedFields,
//           ...totals,
//         },
//         tx
//       );

//     const summary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     return {
//       ...updated,
//       paymentSummary: buildPaymentSummary(
//         updated.invoiceTotal,
//         summary
//       ),
//     };
//   });
// };

// // ==================================================
// // ATTACH POSTED STOCK RECEIPT
// // ==================================================


// // ==================================================
// // ATTACH POSTED STOCK RECEIPT
// // Only OPEN invoices accept receipts.
// // Reopened invoices may have existing payments.
// // ==================================================

// export const attachStockReceiptToInvoice = async (
//   invoiceId,
//   receiptId,
//   actor
// ) => {
//   assertManager(actor);

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);
//     await repository.lockStockReceipt(receiptId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     assertInvoiceOpen(invoice);

//     const receipt =
//       await repository.findStockReceiptForUpdate(
//         receiptId,
//         tx
//       );

//     if (!receipt) {
//       throw new AppError(
//         "Stock receipt not found.",
//         404
//       );
//     }

//     if (receipt.status !== "POSTED") {
//       throw new AppError(
//         "Only posted stock receipts can be attached to an invoice.",
//         409
//       );
//     }

//     if (!receipt.supplierId) {
//       throw new AppError(
//         "This stock receipt has no supplier assigned.",
//         400
//       );
//     }

//     if (receipt.supplierId !== invoice.supplierId) {
//       throw new AppError(
//         "The stock receipt and supplier invoice must belong to the same supplier.",
//         400
//       );
//     }

//     if (receipt.supplierInvoiceId === invoiceId) {
//       throw new AppError(
//         "This stock receipt is already attached to this invoice.",
//         409
//       );
//     }

//     if (receipt.supplierInvoiceId) {
//       throw new AppError(
//         "This stock receipt is already attached to another invoice.",
//         409
//       );
//     }

//     // Preserve existing invoice payment records.
//     // Reopening does not delete or modify payments.
//     const paymentSummary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     await repository.attachReceiptToInvoice(
//       receiptId,
//       invoiceId,
//       tx
//     );

//     const updated = await recalculateInvoiceTotals(
//       invoice,
//       tx
//     );

//     // Protect the invoice balance after recalculation.
//     if (
//       toCents(paymentSummary.paidAmount) >
//       toCents(updated.invoiceTotal)
//     ) {
//       throw new AppError(
//         "This receipt cannot be attached because the recorded payments would exceed the recalculated invoice total.",
//         409
//       );
//     }

//     const updatedSummary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     return {
//       invoice: {
//         ...updated,
//         paymentSummary: buildPaymentSummary(
//           updated.invoiceTotal,
//           updatedSummary
//         ),
//       },
//       attachedReceiptId: receiptId,
//     };
//   });
// };


// // ==================================================
// // DETACH STOCK RECEIPT
// // ==================================================

// export const detachStockReceiptFromInvoice = async (
//   invoiceId,
//   receiptId,
//   actor
// ) => {
//   assertManager(actor);

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);
//     await repository.lockStockReceipt(receiptId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     assertInvoiceOpen(invoice);

//     const receipt =
//       await repository.findStockReceiptForUpdate(
//         receiptId,
//         tx
//       );

//     if (!receipt) {
//       throw new AppError(
//         "Stock receipt not found.",
//         404
//       );
//     }

//     if (receipt.supplierInvoiceId !== invoiceId) {
//       throw new AppError(
//         "This stock receipt is not attached to the selected invoice.",
//         409
//       );
//     }

//     const paymentSummary =
//       await getPaymentSummary(invoiceId, tx);

//     if (paymentSummary.paymentCount > 0) {
//       throw new AppError(
//         "Receipts cannot be detached after invoice payments have been recorded.",
//         409
//       );
//     }

//     await repository.detachReceiptFromInvoice(
//       receiptId,
//       tx
//     );

//     const updated = await recalculateInvoiceTotals(
//       invoice,
//       tx
//     );

//     const updatedSummary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     return {
//       ...updated,
//       paymentSummary: buildPaymentSummary(
//         updated.invoiceTotal,
//         updatedSummary
//       ),
//     };
//   });
// };

// // ==================================================
// // RECORD SUPPLIER INVOICE PAYMENT
// // Only FINALIZED invoices accept payments.
// // ==================================================

// export const recordSupplierInvoicePayment = async (
//   invoiceId,
//   paymentData,
//   actor
// ) => {
//   assertManager(actor);

//   if (!PAYMENT_METHODS.includes(paymentData.method)) {
//     throw new AppError(
//       "Invalid supplier payment method.",
//       400
//     );
//   }

//   assertValidDate(paymentData.paidAt, "payment date");

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     assertInvoiceFinalized(invoice);

//     const summary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     assertPaymentDoesNotExceedBalance(
//       invoice.invoiceTotal,
//       summary.paidAmount,
//       paymentData.amount
//     );

//     const payment =
//       await repository.createSupplierInvoicePayment(
//         {
//           invoiceId,
//           amount: fromCents(
//             toCents(paymentData.amount)
//           ),
//           method: paymentData.method,
//           referenceNumber:
//             paymentData.referenceNumber ?? null,
//           notes: paymentData.notes ?? null,
//           paidAt: paymentData.paidAt ?? new Date(),
//           recordedById: actor.id,
//         },
//         tx
//       );

//     const updatedSummary =
//       await getPaymentSummary(invoiceId, tx);

//     return {
//       payment,
//       summary: buildPaymentSummary(
//         invoice.invoiceTotal,
//         updatedSummary
//       ),
//     };
//   });
// };

// // ==================================================
// // GET SUPPLIER INVOICE PAYMENTS
// // ==================================================

// export const getSupplierInvoicePayments = async (
//   invoiceId,
//   actor
// ) => {
//   assertManager(actor);

//   const invoice = await assertInvoiceExists(invoiceId);

//   const [payments, summary] = await Promise.all([
//     repository.findSupplierInvoicePayments(invoiceId),
//     getPaymentSummary(invoiceId),
//   ]);

//   return {
//     invoiceId,
//     invoiceNumber: invoice.invoiceNumber,
//     supplierName: invoice.supplierName,
//     ...buildPaymentSummary(
//       invoice.invoiceTotal,
//       summary
//     ),
//     payments,
//   };
// };

// // ==================================================
// // FINALIZE SUPPLIER INVOICE
// // ==================================================

// export const finalizeSupplierInvoice = async (
//   invoiceId,
//   actor
// ) => {
//   assertManager(actor);

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     assertInvoiceOpen(invoice);

//     const receiptIds =
//       await repository.findInvoiceReceiptIds(
//         invoiceId,
//         tx
//       );

//     if (!receiptIds.length) {
//       throw new AppError(
//         "Attach at least one posted stock receipt before finalizing this invoice.",
//         400
//       );
//     }

//     // Recalculate using the actual attached receipt totals.
//     const updated = await recalculateInvoiceTotals(
//       invoice,
//       tx
//     );

//     // Protect against historical payments made while the
//     // invoice was OPEN under the previous service behavior.
//     const paymentSummary = await getPaymentSummary(
//       invoiceId,
//       tx
//     );

//     if (
//       toCents(paymentSummary.paidAmount) >
//       toCents(updated.invoiceTotal)
//     ) {
//       throw new AppError(
//         "This invoice cannot be finalized because its recorded payments exceed the recalculated invoice total.",
//         409
//       );
//     }

//     const finalized =
//       await repository.updateSupplierInvoice(
//         invoiceId,
//         {
//           status: INVOICE_STATUS.FINALIZED,
//         },
//         tx
//       );

//     return {
//       ...finalized,
//       paymentSummary: buildPaymentSummary(
//         finalized.invoiceTotal,
//         paymentSummary
//       ),
//     };
//   });
// };

// // ==================================================
// // VOID SUPPLIER INVOICE
// // Payments and attached receipts must be absent.
// // ==================================================

// export const voidSupplierInvoice = async (
//   invoiceId,
//   reason,
//   actor
// ) => {
//   assertManager(actor);

//   if (
//     typeof reason !== "string" ||
//     reason.trim().length < 3
//   ) {
//     throw new AppError(
//       "A valid reason is required to void this invoice.",
//       400
//     );
//   }

//   return repository.runTransaction(async (tx) => {
//     await repository.lockSupplierInvoice(invoiceId, tx);

//     const invoice =
//       await repository.findSupplierInvoiceForUpdate(
//         invoiceId,
//         tx
//       );

//     if (!invoice) {
//       throw new AppError(
//         "Supplier invoice not found.",
//         404
//       );
//     }

//     if (invoice.status === INVOICE_STATUS.VOIDED) {
//       throw new AppError(
//         "This supplier invoice is already voided.",
//         409
//       );
//     }

//     const paymentSummary =
//       await getPaymentSummary(invoiceId, tx);

//     if (paymentSummary.paymentCount > 0) {
//       throw new AppError(
//         "An invoice with recorded payments cannot be voided. Resolve or reverse its payments first.",
//         409
//       );
//     }

//     const receiptIds =
//       await repository.findInvoiceReceiptIds(
//         invoiceId,
//         tx
//       );

//     if (receiptIds.length > 0) {
//       throw new AppError(
//         "An invoice with attached stock receipts cannot be voided. Detach its receipts first.",
//         409
//       );
//     }

//     return repository.updateSupplierInvoice(
//       invoiceId,
//       {
//         status: INVOICE_STATUS.VOIDED,
//         notes: invoice.notes
//           ? `${invoice.notes}\nVoided: ${reason.trim()}`
//           : `Voided: ${reason.trim()}`,
//       },
//       tx
//     );
//   });
// };

import { randomBytes } from "node:crypto";

import * as repository from "./supplier-invoice.repository.js";
import AppError from "../../utils/appError.js";

// ==================================================
// CONSTANTS
// ==================================================

const ADDIS_TIME_ZONE = "Africa/Addis_Ababa";

const INVOICE_STATUS = {
  OPEN: "OPEN",
  FINALIZED: "FINALIZED",
  VOIDED: "VOIDED",
};

const PAYMENT_METHODS = [
  "CASH",
  "CBE",
  "TELEBIRR",
  "BANK_TRANSFER",
];

// ==================================================
// AUTHORIZATION
// ==================================================

const assertManager = (actor) => {
  if (!actor?.id || actor.role !== "MANAGER") {
    throw new AppError(
      "You are not authorized to perform this action.",
      actor?.id ? 403 : 401
    );
  }
};

// ==================================================
// EXACT DECIMAL HELPERS
// All calculations use integer cents (BigInt).
// ==================================================

const toCents = (value) => {
  if (value === null || value === undefined) {
    return 0n;
  }

  const normalized = value.toString().trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    throw new AppError("Invalid financial amount.", 400);
  }

  const [whole, fraction = ""] = normalized.split(".");

  return (
    BigInt(whole) * 100n +
    BigInt(fraction.padEnd(2, "0"))
  );
};

const fromCents = (value) => {
  const negative = value < 0n;
  const absolute = negative ? -value : value;

  const whole = absolute / 100n;
  const fraction = (absolute % 100n)
    .toString()
    .padStart(2, "0");

  return `${negative ? "-" : ""}${whole}.${fraction}`;
};

// ==================================================
// DATE HELPERS
// ==================================================

const getAddisDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ADDIS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}${values.month}${values.day}`;
};

const assertValidDate = (value, fieldName) => {
  if (value === undefined || value === null) return;

  if (
    !(value instanceof Date) ||
    Number.isNaN(value.getTime())
  ) {
    throw new AppError(`Invalid ${fieldName}.`, 400);
  }
};

// ==================================================
// INTERNAL INVOICE NUMBER
// ==================================================

const generateInvoiceNumber = () => {
  const date = getAddisDate();

  const random = randomBytes(6)
    .toString("hex")
    .toUpperCase();

  return `SI-${date}-${random}`;
};

// ==================================================
// SUPPLIER REFERENCE NORMALIZATION
// ==================================================

const normalizeSupplierInvoiceNumber = (value) => {
  if (typeof value !== "string") {
    throw new AppError(
      "Supplier invoice reference number is required.",
      400
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new AppError(
      "Supplier invoice reference number is required.",
      400
    );
  }

  if (normalized.length > 100) {
    throw new AppError(
      "Supplier invoice reference number cannot exceed 100 characters.",
      400
    );
  }

  return normalized;
};

// ==================================================
// INVOICE CALCULATIONS
// ==================================================

const calculateInvoiceTotal = ({
  productPurchaseTotal,
  vatAmount,
  transportationCost,
  otherCharges,
  discountAmount,
}) => {
  const subtotal =
    toCents(productPurchaseTotal) +
    toCents(vatAmount) +
    toCents(transportationCost) +
    toCents(otherCharges);

  const discount = toCents(discountAmount);

  if (discount > subtotal) {
    throw new AppError(
      "Invoice discount cannot exceed the invoice amount before discount.",
      400
    );
  }

  return fromCents(subtotal - discount);
};

const getInvoiceTotals = (receiptTotals) => {
  const totals = {
    productPurchaseTotal: fromCents(
      toCents(receiptTotals.productPurchaseTotal)
    ),

    vatAmount: fromCents(
      toCents(receiptTotals.vatAmount)
    ),

    transportationCost: fromCents(
      toCents(receiptTotals.transportationCost)
    ),

    otherCharges: fromCents(
      toCents(receiptTotals.otherCharges)
    ),

    discountAmount: fromCents(
      toCents(receiptTotals.discountAmount)
    ),
  };

  return {
    ...totals,

    invoiceTotal: calculateInvoiceTotal(totals),
  };
};

// ==================================================
// PAYMENT SUMMARY
// Repository returns totalPaid, not paidAmount.
// ==================================================

const getPaymentSummary = async (invoiceId, db) => {
  const summary =
    await repository.getSupplierInvoicePaymentSummary(
      invoiceId,
      db
    );

  return {
    paidAmount: summary?.totalPaid ?? "0.00",
    paymentCount: Number(summary?.paymentCount ?? 0),
  };
};

const buildPaymentSummary = (invoiceTotal, paymentSummary) => {
  const total = toCents(invoiceTotal);
  const paid = toCents(paymentSummary.paidAmount);

  const outstanding = total - paid;

  let paymentStatus = "UNPAID";

  if (paid > 0n && outstanding > 0n) {
    paymentStatus = "PARTIALLY_PAID";
  } else if (total > 0n && paid >= total) {
    paymentStatus = "PAID";
  }

  return {
    invoiceTotal: fromCents(total),
    paidAmount: fromCents(paid),
    outstandingAmount: fromCents(
      outstanding > 0n ? outstanding : 0n
    ),
    paymentStatus,
    paymentCount: paymentSummary.paymentCount,
  };
};

// ==================================================
// INVOICE ASSERTIONS
// ==================================================

const assertInvoiceExists = async (invoiceId, db) => {
  const invoice =
    await repository.findSupplierInvoiceById(invoiceId, db);

  if (!invoice) {
    throw new AppError("Supplier invoice not found.", 404);
  }

  return invoice;
};

const assertInvoiceOpen = (invoice) => {
  if (invoice.status !== INVOICE_STATUS.OPEN) {
    throw new AppError(
      "Only open supplier invoices can be modified.",
      409
    );
  }
};

const assertInvoiceFinalized = (invoice) => {
  if (invoice.status !== INVOICE_STATUS.FINALIZED) {
    throw new AppError(
      "Only finalized supplier invoices can receive payments.",
      409
    );
  }
};

const assertSupplierReferenceAvailable = async ({
  supplierId,
  supplierInvoiceNumber,
  currentInvoiceId,
  db,
}) => {
  const existing =
    await repository.findSupplierInvoiceBySupplierReference(
      supplierId,
      supplierInvoiceNumber,
      db
    );

  if (existing && existing.id !== currentInvoiceId) {
    throw new AppError(
      "This supplier invoice number is already registered for this supplier.",
      409
    );
  }
};

// ==================================================
// PAYMENT BALANCE VALIDATION
// ==================================================

const assertPaymentDoesNotExceedBalance = (
  invoiceTotal,
  paidAmount,
  newPayment
) => {
  const outstanding =
    toCents(invoiceTotal) - toCents(paidAmount);

  const payment = toCents(newPayment);

  if (payment <= 0n) {
    throw new AppError(
      "Payment amount must be greater than zero.",
      400
    );
  }

  if (outstanding <= 0n) {
    throw new AppError(
      "This supplier invoice has already been fully paid.",
      409
    );
  }

  if (payment > outstanding) {
    throw new AppError(
      `Payment exceeds the outstanding balance of ${fromCents(outstanding)} ETB.`,
      400
    );
  }
};

const assertPaidAmountWithinInvoiceTotal = (
  invoiceTotal,
  paidAmount
) => {
  if (toCents(paidAmount) > toCents(invoiceTotal)) {
    throw new AppError(
      "The recorded payments exceed the recalculated invoice total. This change cannot be completed.",
      409
    );
  }
};

// ==================================================
// RECALCULATE INVOICE FROM ATTACHED POSTED RECEIPTS
//
// All financial totals are aggregated from receipts.
// Invoice-level financial inputs are never used.
// ==================================================

const recalculateInvoiceTotals = async (invoice, db) => {
  const receiptTotals =
    await repository.getInvoiceReceiptTotals(
      invoice.id,
      db
    );

  const totals = getInvoiceTotals(receiptTotals);

  return repository.updateSupplierInvoice(
    invoice.id,
    totals,
    db
  );
};

// ==================================================
// REFRESH OPEN SUPPLIER INVOICE TOTALS
// ==================================================

export const refreshSupplierInvoiceTotals = async (
  invoiceId,
  actor
) => {
  assertManager(actor);

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    assertInvoiceOpen(invoice);

    const paymentSummary =
      await getPaymentSummary(invoiceId, tx);

    const updated = await recalculateInvoiceTotals(
      invoice,
      tx
    );

    assertPaidAmountWithinInvoiceTotal(
      updated.invoiceTotal,
      paymentSummary.paidAmount
    );

    return {
      ...updated,
      paymentSummary: buildPaymentSummary(
        updated.invoiceTotal,
        paymentSummary
      ),
    };
  });
};

// ==================================================
// REOPEN FINALIZED SUPPLIER INVOICE
// MANAGER must provide a reason.
// Existing payment records are preserved.
// ==================================================

export const reopenSupplierInvoice = async (
  invoiceId,
  reason,
  actor
) => {
  assertManager(actor);

  if (
    typeof reason !== "string" ||
    reason.trim().length < 5
  ) {
    throw new AppError(
      "Please provide a reason of at least 5 characters for reopening this invoice.",
      400
    );
  }

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    if (invoice.status !== INVOICE_STATUS.FINALIZED) {
      throw new AppError(
        "Only finalized supplier invoices can be reopened.",
        409
      );
    }

    const paymentSummary = await getPaymentSummary(
      invoiceId,
      tx
    );

    const reopenedAt = new Date().toISOString();

    const auditEntry =
      `[INVOICE REOPENED] ${reopenedAt} | ` +
      `Manager ID: ${actor.id} | ` +
      `Reason: ${reason.trim()}`;

    const updatedNotes = invoice.notes
      ? `${invoice.notes}\n${auditEntry}`
      : auditEntry;

    const reopened =
      await repository.updateSupplierInvoice(
        invoiceId,
        {
          status: INVOICE_STATUS.OPEN,
          notes: updatedNotes,
        },
        tx
      );

    return {
      ...reopened,
      paymentSummary: buildPaymentSummary(
        reopened.invoiceTotal,
        paymentSummary
      ),
    };
  });
};

// ==================================================
// CREATE SUPPLIER INVOICE
//
// Only requires:
// - Supplier
// - Supplier invoice reference
//
// Internal invoice number is generated automatically.
// Financial totals start at zero and are calculated
// when posted stock receipts are attached.
// ==================================================

export const createSupplierInvoice = async (data, actor) => {
  assertManager(actor);

  const supplierId = data?.supplierId;

  if (
    typeof supplierId !== "string" ||
    !supplierId.trim()
  ) {
    throw new AppError(
      "Please select a supplier.",
      400
    );
  }

  const supplierInvoiceNumber =
    normalizeSupplierInvoiceNumber(
      data.supplierInvoiceNumber
    );

  try {
    return await repository.runTransaction(async (tx) => {
      const supplier =
        await repository.findSupplierById(
          supplierId,
          tx
        );

      if (!supplier) {
        throw new AppError("Supplier not found.", 404);
      }

      if (!supplier.isActive) {
        throw new AppError(
          "Cannot create an invoice for an inactive supplier.",
          400
        );
      }

      await assertSupplierReferenceAvailable({
        supplierId: supplier.id,
        supplierInvoiceNumber,
        db: tx,
      });

      const invoiceData = {
        invoiceNumber: generateInvoiceNumber(),

        supplierId: supplier.id,
        supplierName: supplier.name,
        supplierInvoiceNumber,

        invoiceDate: null,
        dueDate: null,

        status: INVOICE_STATUS.OPEN,

        productPurchaseTotal: "0.00",
        vatAmount: "0.00",
        transportationCost: "0.00",
        otherCharges: "0.00",
        discountAmount: "0.00",
        invoiceTotal: "0.00",

        notes: null,
      };

      return repository.createSupplierInvoice(
        invoiceData,
        tx
      );
    });
  } catch (error) {
    if (error?.code === "P2002") {
      throw new AppError(
        "This supplier invoice number is already registered for this supplier.",
        409
      );
    }

    throw error;
  }
};

// ==================================================
// GET ALL SUPPLIER INVOICES
// ==================================================

export const getSupplierInvoices = async (query, actor) => {
  assertManager(actor);

  const page = Math.max(1, Number(query.page ?? 1));
  const limit = Math.min(
    100,
    Math.max(1, Number(query.limit ?? 20))
  );

  const result =
    await repository.findAllSupplierInvoices({
      supplierId: query.supplierId,
      status: query.status,
      search: query.search,
      skip: (page - 1) * limit,
      take: limit,
    });

  const total = Number(result.total ?? 0);

  const invoices = await Promise.all(
    result.invoices.map(async (invoice) => {
      const paymentSummary =
        await getPaymentSummary(invoice.id);

      return {
        ...invoice,
        paymentSummary: buildPaymentSummary(
          invoice.invoiceTotal,
          paymentSummary
        ),
      };
    })
  );

  return {
    invoices,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// ==================================================
// GET SINGLE SUPPLIER INVOICE
// ==================================================

export const getSupplierInvoice = async (
  invoiceId,
  actor
) => {
  assertManager(actor);

  const invoice = await assertInvoiceExists(invoiceId);

  const paymentSummary =
    await getPaymentSummary(invoiceId);

  return {
    ...invoice,
    paymentSummary: buildPaymentSummary(
      invoice.invoiceTotal,
      paymentSummary
    ),
  };
};

// ==================================================
// UPDATE SUPPLIER INVOICE
//
// Only the supplier reference can be edited.
// Financial totals come exclusively from receipts.
// ==================================================

export const updateSupplierInvoice = async (
  invoiceId,
  data,
  actor
) => {
  assertManager(actor);

  if (data.supplierInvoiceNumber === undefined) {
    throw new AppError(
      "No editable supplier invoice information was provided.",
      400
    );
  }

  const nextSupplierInvoiceNumber =
    normalizeSupplierInvoiceNumber(
      data.supplierInvoiceNumber
    );

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    assertInvoiceOpen(invoice);

    await assertSupplierReferenceAvailable({
      supplierId: invoice.supplierId,
      supplierInvoiceNumber: nextSupplierInvoiceNumber,
      currentInvoiceId: invoiceId,
      db: tx,
    });

    const updated =
      await repository.updateSupplierInvoice(
        invoiceId,
        {
          supplierInvoiceNumber:
            nextSupplierInvoiceNumber,
        },
        tx
      );

    const paymentSummary = await getPaymentSummary(
      invoiceId,
      tx
    );

    return {
      ...updated,
      paymentSummary: buildPaymentSummary(
        updated.invoiceTotal,
        paymentSummary
      ),
    };
  });
};

// ==================================================
// ATTACH POSTED STOCK RECEIPT
//
// Only OPEN invoices accept receipts.
// Reopened invoices may have existing payments.
// ==================================================

export const attachStockReceiptToInvoice = async (
  invoiceId,
  receiptId,
  actor
) => {
  assertManager(actor);

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);
    await repository.lockStockReceipt(receiptId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    assertInvoiceOpen(invoice);

    const receipt =
      await repository.findStockReceiptForUpdate(
        receiptId,
        tx
      );

    if (!receipt) {
      throw new AppError(
        "Stock receipt not found.",
        404
      );
    }

    if (receipt.status !== "POSTED") {
      throw new AppError(
        "Only posted stock receipts can be attached to an invoice.",
        409
      );
    }

    if (!receipt.supplierId) {
      throw new AppError(
        "This stock receipt has no supplier assigned.",
        400
      );
    }

    if (receipt.supplierId !== invoice.supplierId) {
      throw new AppError(
        "The stock receipt and supplier invoice must belong to the same supplier.",
        400
      );
    }

    if (receipt.supplierInvoiceId === invoiceId) {
      throw new AppError(
        "This stock receipt is already attached to this invoice.",
        409
      );
    }

    if (receipt.supplierInvoiceId) {
      throw new AppError(
        "This stock receipt is already attached to another invoice.",
        409
      );
    }

    const paymentSummary = await getPaymentSummary(
      invoiceId,
      tx
    );

    await repository.attachReceiptToInvoice(
      receiptId,
      invoiceId,
      tx
    );

    const updated = await recalculateInvoiceTotals(
      invoice,
      tx
    );

    assertPaidAmountWithinInvoiceTotal(
      updated.invoiceTotal,
      paymentSummary.paidAmount
    );

    const updatedSummary = await getPaymentSummary(
      invoiceId,
      tx
    );

    return {
      invoice: {
        ...updated,
        paymentSummary: buildPaymentSummary(
          updated.invoiceTotal,
          updatedSummary
        ),
      },
      attachedReceiptId: receiptId,
    };
  });
};

// ==================================================
// DETACH STOCK RECEIPT
// ==================================================

export const detachStockReceiptFromInvoice = async (
  invoiceId,
  receiptId,
  actor
) => {
  assertManager(actor);

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);
    await repository.lockStockReceipt(receiptId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    assertInvoiceOpen(invoice);

    const receipt =
      await repository.findStockReceiptForUpdate(
        receiptId,
        tx
      );

    if (!receipt) {
      throw new AppError(
        "Stock receipt not found.",
        404
      );
    }

    if (receipt.supplierInvoiceId !== invoiceId) {
      throw new AppError(
        "This stock receipt is not attached to the selected invoice.",
        409
      );
    }

    const paymentSummary =
      await getPaymentSummary(invoiceId, tx);

    if (paymentSummary.paymentCount > 0) {
      throw new AppError(
        "Receipts cannot be detached after invoice payments have been recorded.",
        409
      );
    }

    await repository.detachReceiptFromInvoice(
      receiptId,
      tx
    );

    const updated = await recalculateInvoiceTotals(
      invoice,
      tx
    );

    const updatedSummary = await getPaymentSummary(
      invoiceId,
      tx
    );

    return {
      ...updated,
      paymentSummary: buildPaymentSummary(
        updated.invoiceTotal,
        updatedSummary
      ),
    };
  });
};

// ==================================================
// RECORD SUPPLIER INVOICE PAYMENT
// Only FINALIZED invoices accept payments.
// ==================================================

export const recordSupplierInvoicePayment = async (
  invoiceId,
  paymentData,
  actor
) => {
  assertManager(actor);

  if (!PAYMENT_METHODS.includes(paymentData.method)) {
    throw new AppError(
      "Invalid supplier payment method.",
      400
    );
  }

  assertValidDate(paymentData.paidAt, "payment date");

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    assertInvoiceFinalized(invoice);

    const summary = await getPaymentSummary(
      invoiceId,
      tx
    );

    assertPaymentDoesNotExceedBalance(
      invoice.invoiceTotal,
      summary.paidAmount,
      paymentData.amount
    );

    const payment =
      await repository.createSupplierInvoicePayment(
        {
          invoiceId,
          amount: fromCents(
            toCents(paymentData.amount)
          ),
          method: paymentData.method,
          referenceNumber:
            paymentData.referenceNumber ?? null,
          notes: paymentData.notes ?? null,
          paidAt: paymentData.paidAt ?? new Date(),
          recordedById: actor.id,
        },
        tx
      );

    const updatedSummary =
      await getPaymentSummary(invoiceId, tx);

    return {
      payment,
      summary: buildPaymentSummary(
        invoice.invoiceTotal,
        updatedSummary
      ),
    };
  });
};

// ==================================================
// GET SUPPLIER INVOICE PAYMENTS
// ==================================================

export const getSupplierInvoicePayments = async (
  invoiceId,
  actor
) => {
  assertManager(actor);

  const invoice = await assertInvoiceExists(invoiceId);

  const [payments, summary] = await Promise.all([
    repository.findSupplierInvoicePayments(invoiceId),
    getPaymentSummary(invoiceId),
  ]);

  return {
    invoiceId,
    invoiceNumber: invoice.invoiceNumber,
    supplierName: invoice.supplierName,
    ...buildPaymentSummary(
      invoice.invoiceTotal,
      summary
    ),
    payments,
  };
};

// ==================================================
// FINALIZE SUPPLIER INVOICE
// ==================================================

export const finalizeSupplierInvoice = async (
  invoiceId,
  actor
) => {
  assertManager(actor);

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    assertInvoiceOpen(invoice);

    const receiptIds =
      await repository.findInvoiceReceiptIds(
        invoiceId,
        tx
      );

    if (!receiptIds.length) {
      throw new AppError(
        "Attach at least one posted stock receipt before finalizing this invoice.",
        400
      );
    }

    // Always recalculate from actual attached posted receipts.
    const updated = await recalculateInvoiceTotals(
      invoice,
      tx
    );

    const paymentSummary = await getPaymentSummary(
      invoiceId,
      tx
    );

    assertPaidAmountWithinInvoiceTotal(
      updated.invoiceTotal,
      paymentSummary.paidAmount
    );

    const finalized =
      await repository.updateSupplierInvoice(
        invoiceId,
        {
          status: INVOICE_STATUS.FINALIZED,
        },
        tx
      );

    return {
      ...finalized,
      paymentSummary: buildPaymentSummary(
        finalized.invoiceTotal,
        paymentSummary
      ),
    };
  });
};

// ==================================================
// VOID SUPPLIER INVOICE
// Payments and attached receipts must be absent.
// ==================================================

export const voidSupplierInvoice = async (
  invoiceId,
  reason,
  actor
) => {
  assertManager(actor);

  if (
    typeof reason !== "string" ||
    reason.trim().length < 3
  ) {
    throw new AppError(
      "A valid reason is required to void this invoice.",
      400
    );
  }

  return repository.runTransaction(async (tx) => {
    await repository.lockSupplierInvoice(invoiceId, tx);

    const invoice =
      await repository.findSupplierInvoiceForUpdate(
        invoiceId,
        tx
      );

    if (!invoice) {
      throw new AppError(
        "Supplier invoice not found.",
        404
      );
    }

    if (invoice.status === INVOICE_STATUS.VOIDED) {
      throw new AppError(
        "This supplier invoice is already voided.",
        409
      );
    }

    const paymentSummary =
      await getPaymentSummary(invoiceId, tx);

    if (paymentSummary.paymentCount > 0) {
      throw new AppError(
        "An invoice with recorded payments cannot be voided. Resolve or reverse its payments first.",
        409
      );
    }

    const receiptIds =
      await repository.findInvoiceReceiptIds(
        invoiceId,
        tx
      );

    if (receiptIds.length > 0) {
      throw new AppError(
        "An invoice with attached stock receipts cannot be voided. Detach its receipts first.",
        409
      );
    }

    return repository.updateSupplierInvoice(
      invoiceId,
      {
        status: INVOICE_STATUS.VOIDED,
        notes: invoice.notes
          ? `${invoice.notes}\nVoided: ${reason.trim()}`
          : `Voided: ${reason.trim()}`,
      },
      tx
    );
  });
};
