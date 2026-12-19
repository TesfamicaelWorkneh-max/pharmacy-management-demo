
// import { prisma } from "../../config/database.js";

// // ==================================================
// // TRANSACTION HELPERS
// // ==================================================

// const MAX_TRANSACTION_ATTEMPTS = 5;

// const isRetryableTransactionError = (error) => {
//   return (
//     error?.code === "P2034" ||
//     error?.code === "40001" ||
//     error?.code === "40P01" ||
//     error?.meta?.code === "40001"
//   );
// };

// export const runTransaction = async (callback) => {
//   for (
//     let attempt = 1;
//     attempt <= MAX_TRANSACTION_ATTEMPTS;
//     attempt++
//   ) {
//     try {
//       return await prisma.$transaction(
//         async (tx) => callback(tx),
//         {
//           isolationLevel: "Serializable",
//           maxWait: 10000,
//           timeout: 20000,
//         }
//       );
//     } catch (error) {
//       const shouldRetry =
//         isRetryableTransactionError(error) &&
//         attempt < MAX_TRANSACTION_ATTEMPTS;

//       if (!shouldRetry) {
//         throw error;
//       }
//     }
//   }

//   throw new Error("Transaction failed after maximum retry attempts.");
// };

// // ==================================================
// // ROW LOCKS
// // ==================================================

// export const lockSupplierInvoice = async (
//   invoiceId,
//   db = prisma
// ) => {
//   const rows = await db.$queryRaw`
//     SELECT id
//     FROM "SupplierInvoice"
//     WHERE id = ${invoiceId}
//     FOR UPDATE
//   `;

//   return rows[0] ?? null;
// };

// export const lockStockReceipt = async (
//   receiptId,
//   db = prisma
// ) => {
//   const rows = await db.$queryRaw`
//     SELECT id
//     FROM "StockReceipt"
//     WHERE id = ${receiptId}
//     FOR UPDATE
//   `;

//   return rows[0] ?? null;
// };

// // ==================================================
// // SUPPLIER QUERIES
// // ==================================================

// export const findSupplierById = async (
//   supplierId,
//   db = prisma
// ) => {
//   return db.supplier.findUnique({
//     where: {
//       id: supplierId,
//     },
//   });
// };

// // ==================================================
// // CREATE SUPPLIER INVOICE
// // ==================================================

// export const createSupplierInvoice = async (
//   data,
//   db = prisma
// ) => {
//   return db.supplierInvoice.create({
//     data,
//   });
// };

// // ==================================================
// // FIND SUPPLIER INVOICE
// // ==================================================

// export const findSupplierInvoiceById = async (
//   invoiceId,
//   db = prisma
// ) => {
//   return db.supplierInvoice.findUnique({
//     where: {
//       id: invoiceId,
//     },
//     include: {
//       supplier: true,

//       receipts: {
//         orderBy: {
//           receivedAt: "desc",
//         },
//         include: {
//           _count: {
//             select: {
//               items: true,
//             },
//           },
//         },
//       },

//       payments: {
//         orderBy: [
//           {
//             paidAt: "desc",
//           },
//           {
//             createdAt: "desc",
//           },
//         ],
//         include: {
//           recordedBy: {
//             select: {
//               id: true,
//               username: true,
//             },
//           },
//         },
//       },

//       _count: {
//         select: {
//           receipts: true,
//           payments: true,
//         },
//       },
//     },
//   });
// };

// export const findSupplierInvoiceForUpdate = async (
//   invoiceId,
//   db = prisma
// ) => {
//   return db.supplierInvoice.findUnique({
//     where: {
//       id: invoiceId,
//     },
//     select: {
//       id: true,
//       invoiceNumber: true,
//       supplierId: true,
//       supplierName: true,
//       supplierInvoiceNumber: true,
//       invoiceDate: true,
//       dueDate: true,
//       status: true,
//       productPurchaseTotal: true,
//       vatAmount: true,
//       transportationCost: true,
//       otherCharges: true,
//       discountAmount: true,
//       invoiceTotal: true,
//       notes: true,
//     },
//   });
// };

// // ==================================================
// // LIST SUPPLIER INVOICES
// // ==================================================

// export const findAllSupplierInvoices = async ({
//   supplierId,
//   status,
//   search,
//   skip = 0,
//   take = 20,
//   db = prisma,
// }) => {
//   const where = {
//     ...(supplierId && { supplierId }),
//     ...(status && { status }),

//     ...(search && {
//       OR: [
//         {
//           invoiceNumber: {
//             contains: search,
//             mode: "insensitive",
//           },
//         },
//         {
//           supplierInvoiceNumber: {
//             contains: search,
//             mode: "insensitive",
//           },
//         },
//         {
//           supplierName: {
//             contains: search,
//             mode: "insensitive",
//           },
//         },
//       ],
//     }),
//   };

//   const [invoices, total] = await Promise.all([
//     db.supplierInvoice.findMany({
//       where,
//       orderBy: [
//         {
//           createdAt: "desc",
//         },
//         {
//           id: "desc",
//         },
//       ],
//       skip,
//       take,
//       include: {
//         supplier: true,

//         _count: {
//           select: {
//             receipts: true,
//             payments: true,
//           },
//         },
//       },
//     }),

//     db.supplierInvoice.count({
//       where,
//     }),
//   ]);

//   return {
//     invoices,
//     total,
//   };
// };

// // ==================================================
// // UPDATE SUPPLIER INVOICE
// // ==================================================

// export const updateSupplierInvoice = async (
//   invoiceId,
//   data,
//   db = prisma
// ) => {
//   return db.supplierInvoice.update({
//     where: {
//       id: invoiceId,
//     },
//     data,
//   });
// };

// // ==================================================
// // STOCK RECEIPT QUERIES
// // ==================================================

// export const findStockReceiptById = async (
//   receiptId,
//   db = prisma
// ) => {
//   return db.stockReceipt.findUnique({
//     where: {
//       id: receiptId,
//     },
//     include: {
//       supplier: true,
//       supplierInvoice: true,

//       _count: {
//         select: {
//           items: true,
//         },
//       },
//     },
//   });
// };

// export const findStockReceiptForUpdate = async (
//   receiptId,
//   db = prisma
// ) => {
//   return db.stockReceipt.findUnique({
//     where: {
//       id: receiptId,
//     },
//     select: {
//       id: true,
//       receiptNumber: true,
//       status: true,
//       supplierId: true,
//       supplierName: true,
//       supplierInvoiceId: true,
//       productPurchaseTotal: true,
//       receivedAt: true,
//     },
//   });
// };

// // ==================================================
// // RECEIPT ATTACHMENT
// // ==================================================

// export const attachReceiptToInvoice = async (
//   receiptId,
//   invoiceId,
//   db = prisma
// ) => {
//   return db.stockReceipt.update({
//     where: {
//       id: receiptId,
//     },
//     data: {
//       supplierInvoiceId: invoiceId,
//     },
//   });
// };

// export const detachReceiptFromInvoice = async (
//   receiptId,
//   db = prisma
// ) => {
//   return db.stockReceipt.update({
//     where: {
//       id: receiptId,
//     },
//     data: {
//       supplierInvoiceId: null,
//     },
//   });
// };

// // ==================================================
// // INVOICE RECEIPT TOTAL
// // ==================================================

// export const getInvoiceReceiptPurchaseTotal = async (
//   invoiceId,
//   db = prisma
// ) => {
//   const result = await db.stockReceipt.aggregate({
//     where: {
//       supplierInvoiceId: invoiceId,
//     },
//     _sum: {
//       productPurchaseTotal: true,
//     },
//   });

//   return result._sum.productPurchaseTotal;
// };

// // ==================================================
// // SUPPLIER INVOICE PAYMENTS
// // ==================================================

// export const createSupplierInvoicePayment = async (
//   data,
//   db = prisma
// ) => {
//   return db.supplierInvoicePayment.create({
//     data,
//   });
// };

// export const findSupplierInvoicePayments = async (
//   invoiceId,
//   db = prisma
// ) => {
//   return db.supplierInvoicePayment.findMany({
//     where: {
//       invoiceId,
//     },
//     orderBy: [
//       {
//         paidAt: "desc",
//       },
//       {
//         createdAt: "desc",
//       },
//     ],
//     include: {
//       recordedBy: {
//         select: {
//           id: true,
//           username: true,
//         },
//       },
//     },
//   });
// };

// export const getSupplierInvoicePaymentSummary = async (
//   invoiceId,
//   db = prisma
// ) => {
//   const result = await db.supplierInvoicePayment.aggregate({
//     where: {
//       invoiceId,
//     },
//     _sum: {
//       amount: true,
//     },
//     _count: {
//       id: true,
//     },
//   });

//   return {
//     totalPaid: result._sum.amount,
//     paymentCount: result._count.id,
//   };
// };

// // ==================================================
// // CHECK EXISTING SUPPLIER INVOICE NUMBER
// // ==================================================

// export const findSupplierInvoiceBySupplierReference = async (
//   supplierId,
//   supplierInvoiceNumber,
//   db = prisma
// ) => {
//   return db.supplierInvoice.findFirst({
//     where: {
//       supplierId,
//       supplierInvoiceNumber,
//     },
//   });
// };

// // ==================================================
// // VOID INVOICE SUPPORT
// // ==================================================

// export const findInvoiceReceiptIds = async (
//   invoiceId,
//   db = prisma
// ) => {
//   return db.stockReceipt.findMany({
//     where: {
//       supplierInvoiceId: invoiceId,
//     },
//     select: {
//       id: true,
//     },
//   });
// };

// export const countSupplierInvoicePayments = async (
//   invoiceId,
//   db = prisma
// ) => {
//   return db.supplierInvoicePayment.count({
//     where: {
//       invoiceId,
//     },
//   });
// };

import { prisma } from "../../config/database.js";

// ==================================================
// TRANSACTION HELPERS
// ==================================================

const MAX_TRANSACTION_ATTEMPTS = 5;

const isRetryableTransactionError = (error) => {
  return (
    error?.code === "P2034" ||
    error?.code === "40001" ||
    error?.code === "40P01" ||
    error?.meta?.code === "40001"
  );
};

export const runTransaction = async (callback) => {
  for (
    let attempt = 1;
    attempt <= MAX_TRANSACTION_ATTEMPTS;
    attempt++
  ) {
    try {
      return await prisma.$transaction(
        async (tx) => callback(tx),
        {
          isolationLevel: "Serializable",
          maxWait: 10000,
          timeout: 20000,
        }
      );
    } catch (error) {
      const shouldRetry =
        isRetryableTransactionError(error) &&
        attempt < MAX_TRANSACTION_ATTEMPTS;

      if (!shouldRetry) {
        throw error;
      }
    }
  }

  throw new Error(
    "Transaction failed after maximum retry attempts."
  );
};

// ==================================================
// ROW LOCKS
// ==================================================

export const lockSupplierInvoice = async (
  invoiceId,
  db = prisma
) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "SupplierInvoice"
    WHERE id = ${invoiceId}
    FOR UPDATE
  `;

  return rows[0] ?? null;
};

export const lockStockReceipt = async (
  receiptId,
  db = prisma
) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "StockReceipt"
    WHERE id = ${receiptId}
    FOR UPDATE
  `;

  return rows[0] ?? null;
};

// ==================================================
// SUPPLIER QUERIES
// ==================================================

export const findSupplierById = async (
  supplierId,
  db = prisma
) => {
  return db.supplier.findUnique({
    where: {
      id: supplierId,
    },
  });
};

// ==================================================
// CREATE SUPPLIER INVOICE
// ==================================================

export const createSupplierInvoice = async (
  data,
  db = prisma
) => {
  return db.supplierInvoice.create({
    data,
  });
};

// ==================================================
// FIND SUPPLIER INVOICE
// ==================================================

export const findSupplierInvoiceById = async (
  invoiceId,
  db = prisma
) => {
  return db.supplierInvoice.findUnique({
    where: {
      id: invoiceId,
    },
    include: {
      supplier: true,

      receipts: {
        orderBy: {
          receivedAt: "desc",
        },
        include: {
          _count: {
            select: {
              items: true,
            },
          },
        },
      },

      payments: {
        orderBy: [
          {
            paidAt: "desc",
          },
          {
            createdAt: "desc",
          },
        ],
        include: {
          recordedBy: {
            select: {
              id: true,
              username: true,
            },
          },
        },
      },

      _count: {
        select: {
          receipts: true,
          payments: true,
        },
      },
    },
  });
};

export const findSupplierInvoiceForUpdate = async (
  invoiceId,
  db = prisma
) => {
  return db.supplierInvoice.findUnique({
    where: {
      id: invoiceId,
    },
    select: {
      id: true,
      invoiceNumber: true,
      supplierId: true,
      supplierName: true,
      supplierInvoiceNumber: true,
      invoiceDate: true,
      dueDate: true,
      status: true,
      productPurchaseTotal: true,
      vatAmount: true,
      transportationCost: true,
      otherCharges: true,
      discountAmount: true,
      invoiceTotal: true,
      notes: true,
    },
  });
};

// ==================================================
// LIST SUPPLIER INVOICES
// ==================================================

export const findAllSupplierInvoices = async ({
  supplierId,
  status,
  search,
  skip = 0,
  take = 20,
  db = prisma,
}) => {
  const where = {
    ...(supplierId && { supplierId }),
    ...(status && { status }),

    ...(search && {
      OR: [
        {
          invoiceNumber: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          supplierInvoiceNumber: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          supplierName: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const [invoices, total] = await Promise.all([
    db.supplierInvoice.findMany({
      where,
      orderBy: [
        {
          createdAt: "desc",
        },
        {
          id: "desc",
        },
      ],
      skip,
      take,
      include: {
        supplier: true,

        _count: {
          select: {
            receipts: true,
            payments: true,
          },
        },
      },
    }),

    db.supplierInvoice.count({
      where,
    }),
  ]);

  return {
    invoices,
    total,
  };
};

// ==================================================
// UPDATE SUPPLIER INVOICE
// ==================================================

export const updateSupplierInvoice = async (
  invoiceId,
  data,
  db = prisma
) => {
  return db.supplierInvoice.update({
    where: {
      id: invoiceId,
    },
    data,
  });
};

// ==================================================
// STOCK RECEIPT QUERIES
// ==================================================

export const findStockReceiptById = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceipt.findUnique({
    where: {
      id: receiptId,
    },
    include: {
      supplier: true,
      supplierInvoice: true,

      _count: {
        select: {
          items: true,
        },
      },
    },
  });
};

export const findStockReceiptForUpdate = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceipt.findUnique({
    where: {
      id: receiptId,
    },
    select: {
      id: true,
      receiptNumber: true,
      status: true,
      supplierId: true,
      supplierName: true,
      supplierInvoiceId: true,

      productPurchaseTotal: true,
      vatAmount: true,
      transportationCost: true,
      otherCharges: true,
      discountAmount: true,
      invoiceTotal: true,

      receivedAt: true,
    },
  });
};

// ==================================================
// RECEIPT ATTACHMENT
// ==================================================

export const attachReceiptToInvoice = async (
  receiptId,
  invoiceId,
  db = prisma
) => {
  return db.stockReceipt.update({
    where: {
      id: receiptId,
    },
    data: {
      supplierInvoiceId: invoiceId,
    },
  });
};

export const detachReceiptFromInvoice = async (
  receiptId,
  db = prisma
) => {
  return db.stockReceipt.update({
    where: {
      id: receiptId,
    },
    data: {
      supplierInvoiceId: null,
    },
  });
};

// ==================================================
// AGGREGATE ALL ATTACHED RECEIPT TOTALS
//
// These are the source of truth for supplier invoice
// financial totals.
//
// Multiple receipts attached to the same supplier
// invoice are combined automatically.
// ==================================================

export const getInvoiceReceiptTotals = async (
  invoiceId,
  db = prisma
) => {
  const result = await db.stockReceipt.aggregate({
    where: {
      supplierInvoiceId: invoiceId,
      status: "POSTED",
    },

    _sum: {
      productPurchaseTotal: true,
      vatAmount: true,
      transportationCost: true,
      otherCharges: true,
      discountAmount: true,
    },
  });

  return {
    productPurchaseTotal:
      result._sum.productPurchaseTotal ?? "0.00",

    vatAmount:
      result._sum.vatAmount ?? "0.00",

    transportationCost:
      result._sum.transportationCost ?? "0.00",

    otherCharges:
      result._sum.otherCharges ?? "0.00",

    discountAmount:
      result._sum.discountAmount ?? "0.00",
  };
};

// ==================================================
// LEGACY PRODUCT PURCHASE TOTAL HELPER
// Kept for compatibility with existing callers.
// ==================================================

export const getInvoiceReceiptPurchaseTotal = async (
  invoiceId,
  db = prisma
) => {
  const totals = await getInvoiceReceiptTotals(
    invoiceId,
    db
  );

  return totals.productPurchaseTotal;
};

// ==================================================
// SUPPLIER INVOICE PAYMENTS
// ==================================================

export const createSupplierInvoicePayment = async (
  data,
  db = prisma
) => {
  return db.supplierInvoicePayment.create({
    data,
  });
};

export const findSupplierInvoicePayments = async (
  invoiceId,
  db = prisma
) => {
  return db.supplierInvoicePayment.findMany({
    where: {
      invoiceId,
    },
    orderBy: [
      {
        paidAt: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
    include: {
      recordedBy: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });
};

export const getSupplierInvoicePaymentSummary = async (
  invoiceId,
  db = prisma
) => {
  const result = await db.supplierInvoicePayment.aggregate({
    where: {
      invoiceId,
    },
    _sum: {
      amount: true,
    },
    _count: {
      id: true,
    },
  });

  return {
    totalPaid: result._sum.amount,
    paymentCount: result._count.id,
  };
};

// ==================================================
// CHECK EXISTING SUPPLIER INVOICE NUMBER
// ==================================================

export const findSupplierInvoiceBySupplierReference = async (
  supplierId,
  supplierInvoiceNumber,
  db = prisma
) => {
  return db.supplierInvoice.findFirst({
    where: {
      supplierId,
      supplierInvoiceNumber,
    },
  });
};

// ==================================================
// VOID INVOICE SUPPORT
// ==================================================

export const findInvoiceReceiptIds = async (
  invoiceId,
  db = prisma
) => {
  return db.stockReceipt.findMany({
    where: {
      supplierInvoiceId: invoiceId,
    },
    select: {
      id: true,
    },
  });
};

export const countSupplierInvoicePayments = async (
  invoiceId,
  db = prisma
) => {
  return db.supplierInvoicePayment.count({
    where: {
      invoiceId,
    },
  });
};
