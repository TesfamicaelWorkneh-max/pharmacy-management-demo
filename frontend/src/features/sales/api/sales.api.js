
import { apiRequest } from "@/services/api";

const SALES_ORDER_URL = "/api/sales-orders";
const CHECKOUT_URL = "/api/checkout/orders";
const PAYMENT_URL = "/api/payments/orders";

// ==================================================
// QUERY HELPERS
// ==================================================

const buildQueryString = (params = {}) => {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (
      value === undefined ||
      value === null ||
      value === ""
    ) {
      return;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (
          item !== undefined &&
          item !== null &&
          item !== ""
        ) {
          searchParams.append(key, String(item));
        }
      });

      return;
    }

    searchParams.append(key, String(value));
  });

  const query = searchParams.toString();

  return query ? `?${query}` : "";
};

const requireId = (id, fieldName = "ID") => {
  if (!id) {
    throw new Error(`${fieldName} is required.`);
  }
};

// ==================================================
// SALES ORDERS
// ==================================================

export const getSalesOrders = (params = {}, signal) => {
  return apiRequest(
    `${SALES_ORDER_URL}${buildQueryString(params)}`,
    { signal },
  );
};

export const getSalesOrderById = (orderId, signal) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}`, {
    signal,
  });
};

export const createSalesOrder = (payload) => {
  return apiRequest(SALES_ORDER_URL, {
    method: "POST",
    body: payload,
  });
};

export const addSalesOrderItem = (orderId, payload) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}/items`, {
    method: "POST",
    body: payload,
  });
};

export const updateSalesOrderItem = (
  orderId,
  itemId,
  payload,
) => {
  requireId(orderId, "Sales order ID");
  requireId(itemId, "Sales order item ID");

  return apiRequest(
    `${SALES_ORDER_URL}/${orderId}/items/${itemId}`,
    {
      method: "PATCH",
      body: payload,
    },
  );
};

export const removeSalesOrderItem = (orderId, itemId) => {
  requireId(orderId, "Sales order ID");
  requireId(itemId, "Sales order item ID");

  return apiRequest(
    `${SALES_ORDER_URL}/${orderId}/items/${itemId}`,
    {
      method: "DELETE",
    },
  );
};

export const updateSalesOrderNotes = (orderId, payload) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}/notes`, {
    method: "PATCH",
    body: payload,
  });
};

export const submitSalesOrder = (orderId) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}/submit`, {
    method: "POST",
  });
};

export const claimSalesOrder = (orderId) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}/claim`, {
    method: "POST",
  });
};

export const returnSalesOrderToSeller = (
  orderId,
  payload,
) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}/return`, {
    method: "POST",
    body: payload,
  });
};

export const cancelSalesOrder = (orderId, payload) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${SALES_ORDER_URL}/${orderId}/cancel`, {
    method: "POST",
    body: payload,
  });
};

// ==================================================
// CHECKOUT
// ==================================================

export const getCheckoutQuote = (orderId, signal) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(
    `${CHECKOUT_URL}/${orderId}/quote`,
    { signal },
  );
};

export const finalizeCheckout = (orderId) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(
    `${CHECKOUT_URL}/${orderId}/finalize`,
    {
      method: "POST",
    },
  );
};

// ==================================================
// PAYMENTS
// ==================================================

export const getPaymentsForOrder = (orderId, signal) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${PAYMENT_URL}/${orderId}`, {
    signal,
  });
};

export const createPayment = (orderId, payload) => {
  requireId(orderId, "Sales order ID");

  return apiRequest(`${PAYMENT_URL}/${orderId}`, {
    method: "POST",
    body: payload,
  });
};

export const confirmPayment = (orderId, paymentId) => {
  requireId(orderId, "Sales order ID");
  requireId(paymentId, "Payment ID");

  return apiRequest(
    `${PAYMENT_URL}/${orderId}/${paymentId}/confirm`,
    {
      method: "POST",
    },
  );
};

export const failPayment = (
  orderId,
  paymentId,
  payload,
) => {
  requireId(orderId, "Sales order ID");
  requireId(paymentId, "Payment ID");

  return apiRequest(
    `${PAYMENT_URL}/${orderId}/${paymentId}/fail`,
    {
      method: "POST",
      body: payload,
    },
  );
};

export const voidPayment = (
  orderId,
  paymentId,
  payload,
) => {
  requireId(orderId, "Sales order ID");
  requireId(paymentId, "Payment ID");

  return apiRequest(
    `${PAYMENT_URL}/${orderId}/${paymentId}/void`,
    {
      method: "POST",
      body: payload,
    },
  );
};
