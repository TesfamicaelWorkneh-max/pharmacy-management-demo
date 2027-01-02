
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

  const normalizedReference =
    supplierInvoiceNumber.trim().toLowerCase();

  const result = await getSupplierInvoices(
    {
      supplierId,
      search: supplierInvoiceNumber.trim(),
      page: 1,
      limit: 100,
    },
    signal
  );

  return (
    result.invoices.find(
      (invoice) =>
        invoice.supplierId === supplierId &&
        invoice.supplierInvoiceNumber
          ?.trim()
          .toLowerCase() === normalizedReference
    ) ?? null
  );
}

// ==================================================
// CREATE OR REUSE SUPPLIER INVOICE
// ==================================================

export async function createSupplierInvoice(data) {
  const supplierId = data?.supplierId;
  const supplierInvoiceNumber =
    data?.supplierInvoiceNumber?.trim();

  if (!supplierId || !supplierInvoiceNumber) {
    throw new Error(
      "Supplier and supplier invoice reference are required."
    );
  }

  const existing = await findSupplierInvoiceByReference({
    supplierId,
    supplierInvoiceNumber,
  });

  // Reuse an existing OPEN invoice.
  if (existing) {
    const status = String(existing.status ?? "").toUpperCase();

    if (status === "OPEN") {
      return {
        ...existing,
        reusedExisting: true,
      };
    }

    if (status === "FINALIZED") {
      throw new Error(
        "This supplier invoice already exists and is finalized. Reopen it before attaching another stock receipt."
      );
    }

    if (status === "VOIDED") {
      throw new Error(
        "This supplier invoice reference belongs to a voided invoice and cannot be reused."
      );
    }

    throw new Error(
      `This supplier invoice already exists with status ${status}.`
    );
  }

  // Create a new invoice if no matching reference exists.
  try {
    const response = await apiRequest(BASE_URL, {
      method: "POST",
      body: {
        ...data,
        supplierInvoiceNumber,
      },
    });

    return extractInvoice(response);
  } catch (createError) {
    // Handle a concurrent request that created the invoice
    // after our initial lookup but before this POST.
    let matchingInvoice = null;

    try {
      matchingInvoice =
        await findSupplierInvoiceByReference({
          supplierId,
          supplierInvoiceNumber,
        });
    } catch {
      // Keep the original POST error if the lookup fails.
    }

    if (
      matchingInvoice &&
      String(matchingInvoice.status ?? "").toUpperCase() ===
        "OPEN"
    ) {
      return {
        ...matchingInvoice,
        reusedExisting: true,
      };
    }

    throw createError;
  }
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
