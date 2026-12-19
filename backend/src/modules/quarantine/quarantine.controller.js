
import * as quarantineService from "./quarantine.service.js";

// --------------------------------------------------
// LIST QUARANTINED BATCHES
// --------------------------------------------------

export const getQuarantinedBatches = async (req, res, next) => {
  try {
    const result = await quarantineService.getQuarantinedBatches(
      req.query,
    );

    res.status(200).json({
      status: "success",
      results: result.batches.length,
      pagination: result.pagination,
      data: {
        batches: result.batches,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// BATCH DETAILS AND HISTORY
// --------------------------------------------------

export const getQuarantineBatchById = async (req, res, next) => {
  try {
    const batch = await quarantineService.getQuarantineBatchById(
      req.params.batchId,
    );

    res.status(200).json({
      status: "success",
      data: { batch },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// QUARANTINE BATCH
// --------------------------------------------------

export const quarantineBatch = async (req, res, next) => {
  try {
    const batch = await quarantineService.quarantineBatch(
      req.params.batchId,
      req.body,
      req.user.id,
    );

    res.status(200).json({
      status: "success",
      message: "Batch quarantined successfully.",
      data: { batch },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// RELEASE BATCH
// --------------------------------------------------

export const releaseQuarantinedBatch = async (req, res, next) => {
  try {
    const batch = await quarantineService.releaseQuarantinedBatch(
      req.params.batchId,
      req.body,
      req.user.id,
    );

    res.status(200).json({
      status: "success",
      message: "Quarantined batch released successfully.",
      data: { batch },
    });
  } catch (error) {
    next(error);
  }
};
