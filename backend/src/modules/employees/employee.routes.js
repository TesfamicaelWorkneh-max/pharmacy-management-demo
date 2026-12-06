
import { Router } from "express";

import  authenticate from "../../middlewares/authenticate.middleware.js";
import  authorize  from "../../middlewares/authorize.middleware.js";

import {
  validateCreateEmployee,
  validateEmployeeId,
  validateChangePassword,
  validateUpdateUsername,
  validateResetEmployeePassword
} from "./employee.validation.js";

import {
  createEmployee,
  getAllEmployees,
  deactivateEmployee,
  changeOwnPassword,
  updateOwnUsername,
  updateEmployeeUsername,
  resetEmployeePassword
} from "./employee.controller.js";

const router = Router();

router.use(authenticate);

// Any authenticated employee can manage their own credentials.
router.patch(
  "/me/password",
  validateChangePassword,
  changeOwnPassword
);

router.patch(
  "/me/username",
  validateUpdateUsername,
  updateOwnUsername
);

// Manager-only operations.
router.use(authorize("MANAGER"));

router.post("/", validateCreateEmployee, createEmployee);

router.get("/", getAllEmployees);


router.patch(
  "/:id/deactivate",
  validateEmployeeId,
  deactivateEmployee
);

router.patch(
  "/:id/username",
  validateEmployeeId,
  validateUpdateUsername,
  updateEmployeeUsername
);
router.patch(
  "/:id/password",
  validateEmployeeId,
  validateResetEmployeePassword,
  resetEmployeePassword
);
export default router;
