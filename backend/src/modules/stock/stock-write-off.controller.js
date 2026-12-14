
import * as stockWriteOffService from "./stock-write-off.service.js";

// --------------------------------------------------
// GET ALL STOCK WRITE-OFFS
// --------------------------------------------------

export const getAllStockWriteOffs = async (req, res, next) => {
  try {
    const writeOffs = await stockWriteOffService.getAllStockWriteOffs();

    return res.status(200).json({
      status: "success",
      results: writeOffs.length,
      data: {
        writeOffs,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// GET STOCK WRITE-OFF BY ID
// --------------------------------------------------

export const getStockWriteOffById = async (req, res, next) => {
  try {
    const writeOff =
      await stockWriteOffService.getStockWriteOffById(
        req.params.writeOffId
      );

    return res.status(200).json({
      status: "success",
      data: {
        writeOff,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// CREATE STOCK WRITE-OFF
// --------------------------------------------------

export const createStockWriteOff = async (req, res, next) => {
  try {
    const writeOff =
      await stockWriteOffService.createStockWriteOff(
        req.body,
        req.user.id
      );

    return res.status(201).json({
      status: "success",
      message: "Stock write-off created successfully.",
      data: {
        writeOff,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// UPDATE DRAFT STOCK WRITE-OFF
// --------------------------------------------------

export const updateStockWriteOff = async (req, res, next) => {
  try {
    const writeOff =
      await stockWriteOffService.updateStockWriteOff(
        req.params.writeOffId,
        req.body
      );

    return res.status(200).json({
      status: "success",
      message: "Stock write-off updated successfully.",
      data: {
        writeOff,
      },
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// POST STOCK WRITE-OFF
// --------------------------------------------------

export const postStockWriteOff = async (req, res, next) => {
  try {
    const writeOff =
      await stockWriteOffService.postStockWriteOff(
        req.params.writeOffId,
        req.user.id
      );

    return res.status(200).json({
      status: "success",
      message: "Stock write-off posted successfully.",
      data: {
        writeOff,
      },
    });
  } catch (error) {
    next(error);
  }
};
