
import path from "node:path";

import { extractExcelDocument } from "./excel-extractor.js";
import { extractPdfDocument } from "./pdf-extractor.js";
import { matchImportedProducts } from "./product-matcher.js";

// --------------------------------------------------
// FILE SIGNATURE VALIDATION
// --------------------------------------------------

const hasMagicBytes = (buffer, extension) => {
  if (extension === ".pdf") {
    return (
      buffer.subarray(0, 5).toString("ascii") === "%PDF-"
    );
  }

  if (extension === ".xlsx") {
    return (
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b
    );
  }

  if (extension === ".xls") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    );
  }

  return false;
};

// --------------------------------------------------
// ERROR HELPER
// --------------------------------------------------

const createImportError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;

  return error;
};

// --------------------------------------------------
// PREVIEW STOCK RECEIPT IMPORT
// --------------------------------------------------

export const previewStockReceiptImport = async (file) => {
  if (!file?.buffer) {
    throw createImportError(
      "Please select a document to upload."
    );
  }

  const extension = path
    .extname(file.originalname)
    .toLowerCase();

  if (![".xlsx", ".xls", ".pdf"].includes(extension)) {
    throw createImportError(
      "Only Excel (.xlsx, .xls) and PDF documents are supported."
    );
  }

  if (!hasMagicBytes(file.buffer, extension)) {
    throw createImportError(
      "The uploaded file content does not match its file extension."
    );
  }

  let extraction;

  if (extension === ".xlsx" || extension === ".xls") {
    extraction = extractExcelDocument(file.buffer);

    for (const sheet of extraction.sheets) {
      if (sheet.rows.length > 0) {
        sheet.rows = await matchImportedProducts(sheet.rows);
      }
    }
  } else {
    extraction = await extractPdfDocument(file.buffer);
  }

  return {
    fileName: file.originalname,
    fileSize: file.size,
    ...extraction,
  };
};
