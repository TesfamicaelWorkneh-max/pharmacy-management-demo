
import { Router } from "express";

import {
  login,
  refresh,
  logout,
} from "./auth.controller.js";

import { validateLogin } from "./auth.validation.js";

import authenticate from "../../middlewares/authenticate.middleware.js";

const router = Router();

router.post("/login", validateLogin, login);

router.post("/refresh", refresh);

router.post("/logout", authenticate, logout);

export default router;
