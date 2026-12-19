import express from "express";
import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  getWebsiteAssets,
  updateWebsiteAsset,
} from "./website-asset.controller.js";

import {
  validateUploadedImage,
} from "./website-asset.validation.js";

const router = express.Router();

router.use(authenticate);

// Public website images are read-only through the public endpoint.
// This manager-only route is for administration.
router.use(authorize("MANAGER"));

router.get("/", getWebsiteAssets);

router.put(
  "/:key",
  validateUploadedImage,
  updateWebsiteAsset
);

export default router;