import express from "express";
import {
  getPublicWebsiteAssets,
} from "./website-asset.public.controller.js";

const router = express.Router();

router.get("/", getPublicWebsiteAssets);

export default router;