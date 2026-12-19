import { z } from "zod";

const imageSchema = z.object({
  fileId: z.string().min(1),
  url: z.string().url(),
  fileName: z.string().min(1).max(255),
  mimeType: z.enum([
    "image/jpeg",
    "image/png",
    "image/webp",
  ]),
  fileSize: z.number().int().positive().max(5 * 1024 * 1024),
});

export const validateUploadedImage = (req, res, next) => {
  const result = imageSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      status: "fail",
      message: "Invalid image information",
      errors: result.error.flatten(),
    });
  }

  req.body = result.data;
  next();
};