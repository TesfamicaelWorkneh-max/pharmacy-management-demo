
import * as reportsService from "./reports.service.js";

// --------------------------------------------------
// OVERVIEW
// --------------------------------------------------

export const getOverview = async (req, res, next) => {
  try {
    const data = await reportsService.getOverview(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// PROFIT TREND
// --------------------------------------------------

export const getProfitTrend = async (req, res, next) => {
  try {
    const data = await reportsService.getProfitTrend(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// PRODUCT PROFITABILITY
// --------------------------------------------------

export const getProductProfitability = async (
  req,
  res,
  next,
) => {
  try {
    const data =
      await reportsService.getProductProfitability(
        req.validatedQuery,
      );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// CATEGORY PROFITABILITY
// --------------------------------------------------

export const getCategoryProfitability = async (
  req,
  res,
  next,
) => {
  try {
    const data =
      await reportsService.getCategoryProfitability(
        req.validatedQuery,
      );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// SALES REPORT
// --------------------------------------------------

export const getSalesReport = async (req, res, next) => {
  try {
    const data = await reportsService.getSalesReport(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// RETURNS REPORT
// --------------------------------------------------

export const getReturnsReport = async (req, res, next) => {
  try {
    const data = await reportsService.getReturnsReport(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// PERIOD COMPARISON
// --------------------------------------------------

export const getComparison = async (req, res, next) => {
  try {
    const data = await reportsService.getComparison(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// EXPIRY REPORT
// --------------------------------------------------

export const getExpiryReport = async (req, res, next) => {
  try {
    const data = await reportsService.getExpiryReport();

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// LOW STOCK REPORT
// --------------------------------------------------

export const getLowStockReport = async (req, res, next) => {
  try {
    const data = await reportsService.getLowStockReport();

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// INVENTORY VALUATION REPORT
// --------------------------------------------------

export const getInventoryValuationReport = async (
  req,
  res,
  next,
) => {
  try {
    const data =
      await reportsService.getInventoryValuationReport();

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// LOSS REPORT
// --------------------------------------------------

export const getLossReport = async (req, res, next) => {
  try {
    const data = await reportsService.getLossReport(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};

// --------------------------------------------------
// COMPLETE REPORT EXPORT
// --------------------------------------------------

export const getReportExport = async (req, res, next) => {
  try {
    const data = await reportsService.getReportExport(
      req.validatedQuery,
    );

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (error) {
    next(error);
  }
};
