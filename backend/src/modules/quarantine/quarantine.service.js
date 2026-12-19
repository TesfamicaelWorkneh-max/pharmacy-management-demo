
import AppError from "../../utils/appError.js";
import * as quarantineRepository from "./quarantine.repository.js";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const BUSINESS_TIME_ZONE = "Africa/Addis_Ababa";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getBusinessDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const getDateKey = (date) => {
  if (!date) return null;

  if (date instanceof Date) {
    return date.toISOString().slice(0, 10);
  }

  return date.toString().slice(0, 10);
};

const isExpired = (batch) => {
  const expiryDate = getDateKey(batch.expiryDate);

  return (
    batch.status === "EXPIRED" ||
    (expiryDate !== null && expiryDate < getBusinessDate())
  );
};

const getPagination = (query = {}) => {
  const page = Number(query.page ?? DEFAULT_PAGE);
  const limit = Number(query.limit ?? DEFAULT_LIMIT);

  if (!Number.isInteger(page) || page < 1) {
    throw new AppError("page must be a positive integer.", 400);
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new AppError(
      `limit must be an integer between 1 and ${MAX_LIMIT}.`,
      400,
    );
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
};

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

const normalizeReason = (reason) => reason.trim();

const retryTransaction = async (callback) => {
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await quarantineRepository.runTransaction(callback);
    } catch (error) {
      const retryable =
        error.code === "P2034" ||
        error.code === "40001" ||
        error.code === "40P01";

      if (!retryable || attempt === maxAttempts) {
        throw error;
      }
    }
  }
};

// --------------------------------------------------
// LIST QUARANTINED BATCHES
// --------------------------------------------------

export const getQuarantinedBatches = async (query = {}) => {
  const { page, limit, skip, take } = getPagination(query);

  const search = query.search?.trim();

  const where = {
    status: "QUARANTINED",
    remainingQuantity: { gt: 0 },

    ...(search
      ? {
          OR: [
            {
              batchNumber: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              product: {
                is: {
                  name: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              },
            },
            {
              product: {
                is: {
                  sku: {
                    contains: search,
                    mode: "insensitive",
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

  const result = await quarantineRepository.findQuarantinedBatches({
    where,
    skip,
    take,
  });

  return {
    ...result,
    pagination: buildPagination(page, limit, result.total),
  };
};

// --------------------------------------------------
// BATCH DETAILS AND HISTORY
// --------------------------------------------------

export const getQuarantineBatchById = async (batchId) => {
  const batch = await quarantineRepository.findBatchById(batchId);

  if (!batch) {
    throw new AppError("Inventory batch was not found.", 404);
  }

  return batch;
};

// --------------------------------------------------
// QUARANTINE A BATCH
// --------------------------------------------------

export const quarantineBatch = async (
  batchId,
  data,
  performedById,
) => {
  const reason = normalizeReason(data.reason);

  await retryTransaction(async (tx) => {
    const locked = await quarantineRepository.lockProductBatch(
      batchId,
      tx,
    );

    if (!locked) {
      throw new AppError("Inventory batch was not found.", 404);
    }

    const batch = await quarantineRepository.findBatchById(
      batchId,
      tx,
    );

    if (batch.status === "QUARANTINED") {
      throw new AppError(
        "This batch is already quarantined.",
        409,
      );
    }

    if (batch.status !== "ACTIVE") {
      throw new AppError(
        "Only active batches can be quarantined.",
        400,
      );
    }

    if (isExpired(batch)) {
      throw new AppError(
        "Expired batches cannot be quarantined. Handle them through the expiry and write-off workflow.",
        400,
      );
    }

    if (Number(batch.remainingQuantity) <= 0) {
      throw new AppError(
        "This batch has no remaining stock to quarantine.",
        400,
      );
    }

    await quarantineRepository.updateBatchStatus(
      batchId,
      "QUARANTINED",
      tx,
    );

    await quarantineRepository.createBatchStatusHistory(
      {
        productBatchId: batchId,
        action: "QUARANTINED",
        previousStatus: "ACTIVE",
        newStatus: "QUARANTINED",
        reason,
        notes: data.notes,
        performedById,
      },
      tx,
    );
  });

  return getQuarantineBatchById(batchId);
};

// --------------------------------------------------
// RELEASE A QUARANTINED BATCH
// --------------------------------------------------

export const releaseQuarantinedBatch = async (
  batchId,
  data,
  performedById,
) => {
  const reason = normalizeReason(data.reason);

  await retryTransaction(async (tx) => {
    const locked = await quarantineRepository.lockProductBatch(
      batchId,
      tx,
    );

    if (!locked) {
      throw new AppError("Inventory batch was not found.", 404);
    }

    const batch = await quarantineRepository.findBatchById(
      batchId,
      tx,
    );

    if (batch.status !== "QUARANTINED") {
      throw new AppError(
        "Only quarantined batches can be released.",
        400,
      );
    }

    if (isExpired(batch)) {
      throw new AppError(
        "This batch has expired and cannot be released.",
        400,
      );
    }

    if (Number(batch.remainingQuantity) <= 0) {
      throw new AppError(
        "This batch has no remaining stock to release.",
        400,
      );
    }

    await quarantineRepository.updateBatchStatus(
      batchId,
      "ACTIVE",
      tx,
    );

    await quarantineRepository.createBatchStatusHistory(
      {
        productBatchId: batchId,
        action: "RELEASED",
        previousStatus: "QUARANTINED",
        newStatus: "ACTIVE",
        reason,
        notes: data.notes,
        performedById,
      },
      tx,
    );
  });

  return getQuarantineBatchById(batchId);
};
