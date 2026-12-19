
import { Router } from "express";

import * as quarantineController from "./quarantine.controller.js";

import {
  validateQuarantineBatchId,
  validateQuarantineStatusChange,
  validateQuarantineQuery,
} from "./quarantine.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

const router = Router();

router.use(authenticate);
router.use(authorize("MANAGER"));

// List quarantined batches
router.get(
  "/",
  validateQuarantineQuery,
  quarantineController.getQuarantinedBatches,
);

// Batch details and complete status history
router.get(
  "/:batchId",
  validateQuarantineBatchId,
  quarantineController.getQuarantineBatchById,
);

// Quarantine an active batch
router.post(
  "/:batchId",
  validateQuarantineBatchId,
  validateQuarantineStatusChange,
  quarantineController.quarantineBatch,
);

// Release a quarantined batch
router.patch(
  "/:batchId/release",
  validateQuarantineBatchId,
  validateQuarantineStatusChange,
  quarantineController.releaseQuarantinedBatch,
);

export default router;
