
import express from "express";

import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  validateCreateStockWriteOff,
  validateUpdateStockWriteOff,
  validateStockWriteOffId,
} from "./stock-write-off.validation.js";

import {
  getAllStockWriteOffs,
  getStockWriteOffById,
  createStockWriteOff,
  updateStockWriteOff,
  postStockWriteOff,
} from "./stock-write-off.controller.js";

const router = express.Router();

// All stock write-off endpoints require manager authentication.
router.use(authenticate);
router.use(authorize("MANAGER"));

// GET all stock write-offs
router.get("/", getAllStockWriteOffs);

// GET one stock write-off
router.get("/:writeOffId", validateStockWriteOffId, getStockWriteOffById);

// CREATE draft stock write-off
router.post("/", validateCreateStockWriteOff, createStockWriteOff);

// UPDATE draft stock write-off
router.patch(
  "/:writeOffId",
  validateStockWriteOffId,
  validateUpdateStockWriteOff,
  updateStockWriteOff
);

// POST stock write-off
router.patch(
  "/:writeOffId/post",
  validateStockWriteOffId,
  postStockWriteOff
);

export default router;
