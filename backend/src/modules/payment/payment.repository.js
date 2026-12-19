
import { prisma } from "../../config/database.js";

// --------------------------------------------------
// TRANSACTIONS
// --------------------------------------------------

export const runTransaction = async (callback) => {
  return prisma.$transaction(
    async (tx) => callback(tx),
    {
      isolationLevel: "Serializable",
    }
  );
};

// --------------------------------------------------
// ROW LOCKING
// --------------------------------------------------

export const lockSalesOrder = async (orderId, db) => {
  const rows = await db.$queryRaw`
    SELECT id
    FROM "SalesOrder"
    WHERE id = ${orderId}
    FOR UPDATE
  `;

  return rows.length > 0;
};

// --------------------------------------------------
// SALES ORDER QUERIES
// --------------------------------------------------

export const findSalesOrderForPayment = async (
  orderId,
  db = prisma
) => {
  return db.salesOrder.findUnique({
    where: {
      id: orderId,
    },

    select: {
      id: true,
      orderNumber: true,
      status: true,
      cashierId: true,

      cashier: {
        select: {
          id: true,
          username: true,
          role: true,
          isActive: true,
        },
      },

      sale: {
        select: {
          id: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// PAYMENT QUERIES
// --------------------------------------------------

export const findPaymentsForOrder = async (
  orderId,
  db = prisma
) => {
  return db.payment.findMany({
    where: {
      salesOrderId: orderId,
    },

    include: {
      recordedBy: {
        select: {
          id: true,
          username: true,
        },
      },

      confirmedBy: {
        select: {
          id: true,
          username: true,
        },
      },

      failedBy: {
        select: {
          id: true,
          username: true,
        },
      },

      voidedBy: {
        select: {
          id: true,
          username: true,
        },
      },
    },

    orderBy: [
      {
        createdAt: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
};

// --------------------------------------------------
// ACTIVE PAYMENT QUERIES
// --------------------------------------------------

const ACTIVE_PAYMENT_STATUSES = [
  "PENDING",
  "CONFIRMED",
];

export const findActivePaymentsForOrder = async (
  orderId,
  db = prisma
) => {
  return db.payment.findMany({
    where: {
      salesOrderId: orderId,

      status: {
        in: ACTIVE_PAYMENT_STATUSES,
      },
    },

    select: {
      id: true,
      salesOrderId: true,
      saleId: true,
      status: true,
      amount: true,
      quoteFingerprint: true,
      method: true,
    },

    orderBy: [
      {
        createdAt: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
};

export const findActivePaymentsForQuote = async (
  orderId,
  quoteFingerprint,
  db = prisma
) => {
  return db.payment.findMany({
    where: {
      salesOrderId: orderId,
      quoteFingerprint,

      status: {
        in: ACTIVE_PAYMENT_STATUSES,
      },
    },

    select: {
      id: true,
      salesOrderId: true,
      saleId: true,
      status: true,
      amount: true,
      quoteFingerprint: true,
      method: true,
    },

    orderBy: [
      {
        createdAt: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
};

// --------------------------------------------------
// PAYMENT LOOKUP
// --------------------------------------------------

export const findPaymentByIdForOrder = async (
  orderId,
  paymentId,
  db = prisma
) => {
  return db.payment.findFirst({
    where: {
      id: paymentId,
      salesOrderId: orderId,
    },

    include: {
      recordedBy: {
        select: {
          id: true,
          username: true,
        },
      },

      confirmedBy: {
        select: {
          id: true,
          username: true,
        },
      },

      failedBy: {
        select: {
          id: true,
          username: true,
        },
      },

      voidedBy: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });
};

// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

export const createPayment = async (
  paymentData,
  db = prisma
) => {
  return db.payment.create({
    data: {
      salesOrderId: paymentData.salesOrderId,

      method: paymentData.method,
      amount: paymentData.amount,

      quoteFingerprint: paymentData.quoteFingerprint,

      referenceNumber:
        paymentData.referenceNumber ?? null,

      notes: paymentData.notes ?? null,

      recordedById: paymentData.recordedById,
    },
  });
};

// --------------------------------------------------
// UPDATE PAYMENT STATUS
// --------------------------------------------------

export const updatePaymentStatus = async (
  paymentId,
  updateData,
  db = prisma
) => {
  return db.payment.update({
    where: {
      id: paymentId,
    },

    data: updateData,
  });
};
