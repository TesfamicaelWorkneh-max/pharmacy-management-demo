import * as returnsService from "./returns.service.js";

export const getAllReturns = async (req, res) => {
  const result = await returnsService.getAllSaleReturns(
    req.user,
    req.query
  );

  res.status(200).json({
    status: "success",
    results: result.pagination.totalRecords,
    data: {
      returns: result.returns,
      pagination: result.pagination,
    },
  });
};

export const getReturnById = async (req, res) => {
  const saleReturn = await returnsService.getSaleReturnById(
    req.params.returnId, req.user
  );
  res.status(200).json({
    status: "success",
    data: { saleReturn },
  });
};

export const getEligibleSaleItems = async (req, res) => {
  const result = await returnsService.getEligibleSaleItems(
    req.params.saleId, req.user
  );
  res.status(200).json({
    status: "success",
    data: result,
  });
};

export const createReturn = async (req, res) => {
  const saleReturn = await returnsService.createSaleReturn(
    req.params.saleId, req.body, req.user
  );
  res.status(201).json({
    status: "success",
    message: "Sales return request registered and sent for manager approval.",
    data: { saleReturn },
  });
};

export const approveReturn = async (req, res) => {
  const saleReturn = await returnsService.approveSaleReturn(
    req.params.returnId, req.body, req.user
  );
  res.status(200).json({
    status: "success",
    message: "Sales return approved successfully.",
    data: { saleReturn },
  });
};

export const rejectReturn = async (req, res) => {
  const saleReturn = await returnsService.rejectSaleReturn(
    req.params.returnId, req.body.reason, req.user
  );
  res.status(200).json({
    status: "success",
    message: "Sales return rejected.",
    data: { saleReturn },
  });
};

export const recordRefund = async (req, res) => {
  const saleReturn = await returnsService.recordRefundPayout(
    req.params.returnId, req.body, req.user
  );
  res.status(201).json({
    status: "success",
    message: "Customer refund payout recorded successfully.",
    data: { saleReturn },
  });
};
