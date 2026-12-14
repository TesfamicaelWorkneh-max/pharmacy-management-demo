
import * as salesOrderService from "./sales-order.service.js";

// --------------------------------------------------
// GET ALL SALES ORDERS
// --------------------------------------------------

export const getAllSalesOrders = async (req, res) => {
  const result = await salesOrderService.getAllSalesOrders(
    req.user,
    {
      page: req.query.page,
      limit: req.query.limit,
      status: req.query.status,
    }
  );

  res.status(200).json({
    status: "success",
    results: result.orders.length,
    data: result,
  });
};

// --------------------------------------------------
// GET SALES ORDER BY ID
// --------------------------------------------------

export const getSalesOrderById = async (req, res) => {
  const order = await salesOrderService.getSalesOrderById(
    req.params.orderId,
    req.user
  );

  res.status(200).json({
    status: "success",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// CREATE SALES ORDER
// --------------------------------------------------

export const createSalesOrder = async (req, res) => {
  const order = await salesOrderService.createSalesOrder(
    req.body,
    req.user
  );

  res.status(201).json({
    status: "success",
    message: "Sales order created successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// ADD SALES ORDER ITEM
// --------------------------------------------------

export const addSalesOrderItem = async (req, res) => {
  const order = await salesOrderService.addSalesOrderItem(
    req.params.orderId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order item added successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// UPDATE SALES ORDER ITEM
// --------------------------------------------------

export const updateSalesOrderItem = async (req, res) => {
  const order = await salesOrderService.updateSalesOrderItem(
    req.params.orderId,
    req.params.itemId,
    req.body.quantity,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order item updated successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// REMOVE SALES ORDER ITEM
// --------------------------------------------------

export const removeSalesOrderItem = async (req, res) => {
  const order = await salesOrderService.removeSalesOrderItem(
    req.params.orderId,
    req.params.itemId,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order item removed successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// UPDATE SALES ORDER NOTES
// --------------------------------------------------

export const updateSalesOrderNotes = async (req, res) => {
  const order = await salesOrderService.updateSalesOrderNotes(
    req.params.orderId,
    req.body,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order notes updated successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// SUBMIT SALES ORDER
// --------------------------------------------------

export const submitSalesOrder = async (req, res) => {
  const order = await salesOrderService.submitSalesOrder(
    req.params.orderId,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order submitted successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// CLAIM SALES ORDER
// --------------------------------------------------

export const claimSalesOrder = async (req, res) => {
  const order = await salesOrderService.claimSalesOrder(
    req.params.orderId,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order claimed successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// RETURN SALES ORDER TO SELLER
// --------------------------------------------------

export const returnSalesOrderToSeller = async (req, res) => {
  const order = await salesOrderService.returnSalesOrderToSeller(
    req.params.orderId,
    req.body.reason,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order returned to seller successfully.",
    data: {
      order,
    },
  });
};

// --------------------------------------------------
// CANCEL SALES ORDER
// --------------------------------------------------

export const cancelSalesOrder = async (req, res) => {
  const order = await salesOrderService.cancelSalesOrder(
    req.params.orderId,
    req.body.reason,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Sales order cancelled successfully.",
    data: {
      order,
    },
  });
};
