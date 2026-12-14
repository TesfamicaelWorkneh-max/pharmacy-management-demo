
import * as paymentService from "./payment.service.js";

// --------------------------------------------------
// GET PAYMENTS FOR SALES ORDER
// --------------------------------------------------

export const getPaymentsForOrder = async (req, res) => {
  const result = await paymentService.getPaymentsForOrder(
    req.params.orderId,
    req.user
  );

  res.status(200).json({
    status: "success",
    results: result.payments.length,
    data: result,
  });
};

// --------------------------------------------------
// CREATE PAYMENT
// --------------------------------------------------

export const createPayment = async (req, res) => {
  const payment = await paymentService.createPayment(
    req.params.orderId,
    req.body,
    req.user
  );

  res.status(201).json({
    status: "success",
    message: "Payment recorded successfully. Awaiting confirmation.",
    data: {
      payment,
    },
  });
};

// --------------------------------------------------
// CONFIRM PAYMENT
// --------------------------------------------------

export const confirmPayment = async (req, res) => {
  const payment = await paymentService.confirmPayment(
    req.params.orderId,
    req.params.paymentId,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Payment confirmed successfully.",
    data: {
      payment,
    },
  });
};

// --------------------------------------------------
// FAIL PAYMENT
// --------------------------------------------------

export const failPayment = async (req, res) => {
  const payment = await paymentService.failPayment(
    req.params.orderId,
    req.params.paymentId,
    req.body.reason,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Payment marked as failed.",
    data: {
      payment,
    },
  });
};

// --------------------------------------------------
// VOID PAYMENT
// --------------------------------------------------

export const voidPayment = async (req, res) => {
  const payment = await paymentService.voidPayment(
    req.params.orderId,
    req.params.paymentId,
    req.body.reason,
    req.user
  );

  res.status(200).json({
    status: "success",
    message: "Payment voided successfully.",
    data: {
      payment,
    },
  });
};
