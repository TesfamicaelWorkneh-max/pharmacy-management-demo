
import multer from "multer";
import path from "node:path";

const ALLOWED_EXTENSIONS = new Set([
  ".xlsx",
  ".xls",
  ".pdf",
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const createUploadError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;
  return error;
};

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
    fields: 5,
    parts: 6,
  },

  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(extension)) {
      return callback(
        createUploadError(
          "Only Excel (.xlsx, .xls) and PDF files are supported."
        )
      );
    }

    callback(null, true);
  },
});

export const uploadStockReceiptDocument = upload.single("file");
