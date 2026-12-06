import { z } from "zod";
import AppError from "../../utils/appError.js";
const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, { message: "Username must be at least 3 characters long" })
  .max(30, { message: "Username cannot exceed 30 characters" });
const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters long" })
  .refine(
    (password) => Buffer.byteLength(password, "utf8") <= 72,
    { message: "Password cannot exceed 72 UTF-8 bytes" }
  );
export const loginSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
});


   //validation middleware for login
export const validateLogin = (req, res, next) => {
  const result = loginSchema.safeParse(req.body);

  if (!result.success) {
    return next(
      new AppError("Invalid login input", 400)
    );
  }

  req.body = result.data;

  next();
};
