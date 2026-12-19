import express from "express";
import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";
import {
  getUploadAuthentication,
} from "./imagekit.controller.js";

const router = express.Router();

router.get(
  "/auth",
  authenticate,
  authorize("MANAGER"),
  getUploadAuthentication
);

export default router;