
import { z } from "zod";
import AppError from "../../utils/appError.js";

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(30);

const passwordSchema = z
  .string()
  .min(8)
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    {
      message: "Password cannot exceed 72 UTF-8 bytes",
    }
  );

// Employee creation schema.
const createEmployeeSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  role: z.enum(["CASHIER", "SELLER"]),
});

// Employee ID schema.
const employeeIdSchema = z.object({
  id: z.string().uuid(),
});


const changePasswordSchema = z.object({
  currentPassword: passwordSchema,
  newPassword: passwordSchema,
}).refine(
  (data) => data.currentPassword !== data.newPassword,
  {
    message: "New password must be different from current password",
    path: ["newPassword"],
  }
);

const updateUsernameSchema = z.object({
  username: usernameSchema,
});

const resetEmployeePasswordSchema = z.object({
  newPassword: passwordSchema,
});


// Validate employee creation input.
export const validateCreateEmployee = (req, res, next) => {
  const result = createEmployeeSchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid employee input", 400));
  }

  req.body = result.data;
  next();
};

// Validate employee ID.
export const validateEmployeeId = (req, res, next) => {
  const result = employeeIdSchema.safeParse(req.params);

  if (!result.success) {
    return next(new AppError("Invalid employee ID", 400));
  }

  next();
};

export const validateChangePassword = (req, res, next) => {
  const result = changePasswordSchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid password input", 400));
  }

  req.body = result.data;
  next();
};

export const validateUpdateUsername = (req, res, next) => {
  const result = updateUsernameSchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid username input", 400));
  }

  req.body = result.data;
  next();
};
export const validateResetEmployeePassword = (req, res, next) => {
  const result = resetEmployeePasswordSchema.safeParse(req.body);

  if (!result.success) {
    return next(new AppError("Invalid password input", 400));
  }

  req.body = result.data;
  next();
};
