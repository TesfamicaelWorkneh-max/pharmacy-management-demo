
import { apiRequest } from "@/services/api";

const BASE_URL = "/api/supplier-invoices";

// ==================================================
// RESPONSE HELPERS
// ==================================================

const getPayload = (response) => response?.data ?? response ?? {};

const getData = (response) => {
  let data = getPayload(response);

  // Handle nested Express/API response wrappers.
  while (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    data.data &&
    typeof data.data === "object"
  ) {
    data = data.data;
  }

  return data ?? {};
};

const extractInvoice = (response) => {
  const data = getData(response);

  return data.invoice ?? data;
};

const extractInvoices = (response) => {
  const data = getData(response);

  const invoices =
    data.invoices ??
    (Array.isArray(data) ? data : []);

  return {
    invoices: Array.isArray(invoices) ? invoices : [],
    pagination: data.pagination ?? data.meta ?? null,
    total: data.total ?? data.count ?? null,
    results: data.results ?? invoices.length,
  };
};

const extractPayments = (response) => {
  const data = getData(response);

  const payments =
    data.payments ??
    (Array.isArray(data) ? data : []);

  const summary =
    data.summary ??
    data.paymentSummary ?? {
      invoiceTotal: data.invoiceTotal ?? null,
      paidAmount: data.paidAmount ?? 0,
      outstanding:
        data.outstanding ??
        data.outstandingBalance ??
        data.outstandingAmount ??
        0,
      status: data.status ?? data.paymentStatus ?? null,
      paymentCount: data.paymentCount ?? payments.length,
    };

  return {
    payments: Array.isArray(payments) ? payments : [],
    summary,
    invoice: data.invoice ?? null,
    pagination: data.pagination ?? data.meta ?? null,
  };
};

// ==================================================
// SUPPLIER INVOICES
// ==================================================

export async function getSupplierInvoices(params = {}, signal) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const queryString = query.toString();

  const response = await apiRequest(
    `${BASE_URL}${queryString ? `?${queryString}` : ""}`,
    {
      method: "GET",
      signal,
    }
  );

  return extractInvoices(response);
}

export async function getSupplierInvoiceById(invoiceId, signal) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}`,
    {
      method: "GET",
      signal,
    }
  );

  return extractInvoice(response);
}

// ==================================================
// FIND INVOICE BY SUPPLIER + SUPPLIER REFERENCE
// ==================================================

export async function findSupplierInvoiceByReference({
  supplierId,
  supplierInvoiceNumber,
  signal,
}) {
  if (!supplierId || !supplierInvoiceNumber?.trim()) {
    return null;
  }

  const result = await getSupplierInvoices(
    {
      supplierId,
      search: supplierInvoiceNumber.trim(),
      limit: 100,
    },
    signal
  );

  const normalizedReference =
    supplierInvoiceNumber.trim().toLowerCase();

  return (
    result.invoices.find(
      (invoice) =>
        invoice.supplierId === supplierId &&
        invoice.supplierInvoiceNumber
          ?.trim()
          .toLowerCase() === normalizedReference &&
        invoice.status !== "VOIDED"
    ) ?? null
  );
}

// ==================================================
// CREATE / UPDATE
// ==================================================

export async function createSupplierInvoice(data) {
  const response = await apiRequest(BASE_URL, {
    method: "POST",
    body: data,
  });

  return extractInvoice(response);
}

export async function updateSupplierInvoice(invoiceId, data) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}`,
    {
      method: "PATCH",
      body: data,
    }
  );

  return extractInvoice(response);
}

// ==================================================
// STOCK RECEIPT ATTACHMENT
// ==================================================

export async function attachStockReceipt(invoiceId, receiptId) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/receipts`,
    {
      method: "POST",
      body: { receiptId },
    }
  );

  return extractInvoice(response);
}

export async function detachStockReceipt(invoiceId, receiptId) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/receipts/${encodeURIComponent(receiptId)}`,
    {
      method: "DELETE",
    }
  );

  return extractInvoice(response);
}

// ==================================================
// SUPPLIER INVOICE PAYMENTS
// ==================================================

export async function getSupplierInvoicePayments(invoiceId, signal) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/payments`,
    {
      method: "GET",
      signal,
    }
  );

  return extractPayments(response);
}

export async function createSupplierInvoicePayment(invoiceId, data) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/payments`,
    {
      method: "POST",
      body: data,
    }
  );

  return getData(response);
}

// ==================================================
// FINALIZE / REOPEN / VOID
// ==================================================

export async function finalizeSupplierInvoice(invoiceId) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/finalize`,
    {
      method: "POST",
    }
  );

  return extractInvoice(response);
}

export async function reopenSupplierInvoice(invoiceId, reason) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/reopen`,
    {
      method: "POST",
      body: { reason },
    }
  );

  return extractInvoice(response);
}

export async function voidSupplierInvoice(invoiceId, reason) {
  const response = await apiRequest(
    `${BASE_URL}/${encodeURIComponent(invoiceId)}/void`,
    {
      method: "POST",
      body: { reason },
    }
  );

  return extractInvoice(response);
}
