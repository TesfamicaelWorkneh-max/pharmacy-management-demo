import express from "express";
import authenticate from "../../middlewares/authenticate.middleware.js";
import authorize from "../../middlewares/authorize.middleware.js";

import {
  getMyProfileImage,
  updateMyProfileImage,
  removeMyProfileImage,
} from "./website-asset.profile.controller.js";

import {
  validateUploadedImage,
} from "./website-asset.validation.js";

const router = express.Router();

router.use(authenticate);
router.use(authorize("MANAGER"));

router.get("/", getMyProfileImage);

router.put(
  "/",
  validateUploadedImage,
  updateMyProfileImage
);

router.delete("/", removeMyProfileImage);

export default router;