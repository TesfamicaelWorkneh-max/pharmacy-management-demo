
import {
  previewStockReceiptImport,
} from "./stock-receipt-import.service.js";

export const previewImport = async (req, res, next) => {
  try {
    const result = await previewStockReceiptImport(req.file);

    return res.status(200).json({
      status: "success",
      message: "Document extracted successfully. Review the extracted information.",
      data: {
        preview: result,
      },
    });
  } catch (error) {
    next(error);
  }
};
