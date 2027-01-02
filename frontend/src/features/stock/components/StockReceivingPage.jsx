
"use client";

import { useMemo, useState } from "react";

import {
  Plus,
  Package,
  FileText,
  CheckCircle2,
  Wallet,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileUp,
  PencilLine,
} from "lucide-react";

import SearchInput from "@/components/ui/SearchInput";

import StockReceiptTable from "./StockReceiptTable";
import StockReceiptForm from "./StockReceiptForm";
import StockReceiptDetails from "./StockReceiptDetails";
import PostStockReceiptDialog from "./PostStockReceiptDialog";
import BatchPriceManagementDialog from "./BatchPriceManagementDialog";
import BatchPriceSelectorDialog from "./BatchPriceSelectorDialog";
import StockReceiptBulkImport from "./StockReceiptBulkImport";

import {
  filterStockReceipts,
  getReceiptSummary,
  formatCurrency,
} from "../utils/stock-receipt.utils";

const PAGE_SIZE = 10;

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const extractReceiptId = (result) =>
  result?.id ||
  result?.receipt?.id ||
  result?.data?.receipt?.id ||
  result?.data?.id ||
  null;

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });

const getProductName = (item) =>
  item?.product?.name ||
  item?.productName ||
  "Unnamed product";

const getPurchaseUnitName = (item) =>
  item?.purchaseUnit?.name ||
  item?.purchaseUnit?.unit?.name ||
  item?.purchaseUnitName ||
  "Unit";

const getCategoryName = (product) =>
  product?.category?.name ||
  product?.categoryName ||
  product?.category?.categoryName ||
  "";

const getSubcategoryName = (product) =>
  product?.subcategory?.name ||
  product?.subcategoryName ||
  product?.subcategory?.subcategoryName ||
  "";

const getBrandName = (product) =>
  product?.brand?.name ||
  product?.brandName ||
  product?.brand?.brandName ||
  "";

const getProductDescription = (product) =>
  product?.description ||
  product?.productDescription ||
  "";

const formatQuantity = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });

const formatRequestDate = (value) => {
  if (!value) return new Date().toLocaleDateString();

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? new Date().toLocaleDateString()
    : date.toLocaleDateString();
};

// --------------------------------------------------
// PURCHASE REQUEST PRINT / PDF
// --------------------------------------------------

const downloadPurchaseRequest = (receipt) => {
  if (!receipt) return;

  const supplierName =
    receipt.supplier?.name ||
    receipt.supplierName ||
    "Supplier";

  const requestNumber =
    receipt.receiptNumber ||
    receipt.requestNumber ||
    "Draft purchase request";

  const requestDate = formatRequestDate(
    receipt.createdAt || receipt.receivedAt
  );

  const items = receipt.items || [];

  const rows = items
    .map((item, index) => {
      const product = item.product || {};

      const productName = getProductName(item);
      const sku = product.sku || item.sku || "";

      const category = getCategoryName(product);
      const subcategory = getSubcategoryName(product);
      const brand = getBrandName(product);
      const description = getProductDescription(product);

      const unit = getPurchaseUnitName(item);
      const quantity = formatQuantity(item.requestedQuantity);

      const notes = item.notes || "";

      const productDetails = [
        category
          ? `<div><span class="detail-label">Category:</span> ${escapeHtml(category)}</div>`
          : "",
        subcategory
          ? `<div><span class="detail-label">Subcategory:</span> ${escapeHtml(subcategory)}</div>`
          : "",
        brand
          ? `<div><span class="detail-label">Brand:</span> ${escapeHtml(brand)}</div>`
          : "",
        description
          ? `<div class="description"><span class="detail-label">Description:</span> ${escapeHtml(description)}</div>`
          : "",
      ]
        .filter(Boolean)
        .join("");

      const specifications = [
        description
          ? `<div><strong>Description:</strong> ${escapeHtml(description)}</div>`
          : "",
        notes
          ? `<div class="notes"><strong>Additional notes:</strong> ${escapeHtml(notes)}</div>`
          : "",
      ]
        .filter(Boolean)
        .join("");

      return `
        <tr>
          <td class="number">${index + 1}</td>
          <td>
            <strong class="product-name">
              ${escapeHtml(productName)}
            </strong>
            ${
              sku
                ? `<div class="sku">SKU: ${escapeHtml(sku)}</div>`
                : ""
            }
            ${
              productDetails
                ? `<div class="product-details">${productDetails}</div>`
                : `<div class="product-details muted">No additional product details</div>`
            }
          </td>
          <td>${escapeHtml(unit)}</td>
          <td class="quantity">${escapeHtml(quantity)}</td>
          <td class="specifications">
            ${specifications || `<span class="muted">—</span>`}
          </td>
        </tr>
      `;
    })
    .join("");

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>${escapeHtml(requestNumber)}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Arial, Helvetica, sans-serif;
            color: #222;
            margin: 0;
            padding: 36px;
            font-size: 12px;
          }
          .header {
            border-bottom: 2px solid #166534;
            padding-bottom: 18px;
            margin-bottom: 24px;
          }
          h1 {
            margin: 0 0 8px;
            color: #166534;
            font-size: 24px;
          }
          .subtitle { color: #666; font-size: 12px; }
          .meta {
            display: flex;
            justify-content: space-between;
            gap: 20px;
            margin-bottom: 25px;
          }
          .meta-block { font-size: 13px; line-height: 1.8; }
          .meta-block strong {
            display: block;
            color: #555;
            font-size: 11px;
            text-transform: uppercase;
            margin-top: 5px;
          }
          h2 { font-size: 15px; margin: 25px 0 12px; }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 11px;
          }
          th, td {
            border: 1px solid #ddd;
            padding: 10px 8px;
            text-align: left;
            vertical-align: top;
          }
          th {
            background: #f0fdf4;
            color: #166534;
            font-weight: 700;
          }
          .number { text-align: center; width: 5%; }
          .product-name { font-size: 12px; color: #222; }
          .sku { color: #777; font-size: 10px; margin-top: 4px; }
          .product-details {
            margin-top: 7px;
            line-height: 1.6;
            color: #444;
            font-size: 10px;
          }
          .detail-label { font-weight: 700; color: #555; }
          .description { margin-top: 3px; }
          .quantity {
            text-align: right;
            font-weight: 700;
            white-space: nowrap;
          }
          .specifications { line-height: 1.6; }
          .specifications > div + div { margin-top: 5px; }
          .notes { color: #555; }
          .muted { color: #999; }
          .footer {
            margin-top: 35px;
            padding-top: 15px;
            border-top: 1px solid #ddd;
            color: #777;
            font-size: 10px;
            text-align: center;
            line-height: 1.6;
          }
          .signature {
            display: flex;
            justify-content: space-between;
            gap: 40px;
            margin-top: 65px;
            font-size: 11px;
          }
          .signature div {
            width: 40%;
            border-top: 1px solid #777;
            padding-top: 8px;
          }
          @media print {
            body { padding: 0; }
            thead { display: table-header-group; }
            tr { page-break-inside: avoid; }
            @page { size: A4; margin: 15mm; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Purchase Request</h1>
          <div class="subtitle">
            Requested products and quantities for supplier delivery
          </div>
        </div>

        <div class="meta">
          <div class="meta-block">
            <strong>Request reference</strong>
            ${escapeHtml(requestNumber)}
            <strong>Supplier</strong>
            ${escapeHtml(supplierName)}
          </div>
          <div class="meta-block">
            <strong>Request date</strong>
            ${escapeHtml(requestDate)}
          </div>
        </div>

        <h2>Requested products</h2>

        <table>
          <thead>
            <tr>
              <th style="width: 5%">No.</th>
              <th style="width: 32%">Product details</th>
              <th style="width: 15%">Purchase unit</th>
              <th style="width: 15%">Requested quantity</th>
              <th style="width: 33%">Specifications / Notes</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows ||
              `<tr><td colspan="5">No products added.</td></tr>`
            }
          </tbody>
        </table>

        <div class="signature">
          <div>Authorized by</div>
          <div>Supplier acknowledgment</div>
        </div>

        <div class="footer">
          This document is a purchase request only. It does not confirm
          delivery, payment, or receipt of inventory.
        </div>
      </body>
    </html>
  `;

  const printWindow = window.open(
    "",
    "_blank",
    "width=900,height=700"
  );

  if (!printWindow) {
    throw new Error(
      "Your browser blocked the print window. Allow pop-ups and try again."
    );
  }

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();

  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
};

// --------------------------------------------------
// PAGE
// --------------------------------------------------

export default function StockReceivingPage({
  receipts = [],
  suppliers = [],
  products = [],
  invoices = [],
  openInvoices = null,

  isLoading = false,
  isSaving = false,
  isPosting = false,
  isCreatingSupplier = false,
  isCreatingInvoice = false,
  isAttachingInvoice = false,
  isDeleting = false,

  error = null,
  canManagePrices = false,

  onCreate,
  onUpdate,
  onPost,
  onDelete,
  onCreateSupplier,
  onCreateInvoice,
  onFindInvoiceByReference,
  onReopenInvoice,
  onAttachReceipt,
  onFetchReceipt,
  onPricesUpdated,
  onPreviewImport,
  onRetry,
}) {
  const [receivingMode, setReceivingMode] = useState("MANUAL");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingReceipt, setEditingReceipt] = useState(null);
  const [formMode, setFormMode] = useState("request");

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const [postOpen, setPostOpen] = useState(false);
  const [receiptToPost, setReceiptToPost] = useState(null);

  const [pendingInvoiceLinks, setPendingInvoiceLinks] = useState({});

  const [priceDialogOpen, setPriceDialogOpen] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState(null);

  const [batchSelectorOpen, setBatchSelectorOpen] = useState(false);
  const [receiptForBatchSelection, setReceiptForBatchSelection] =
    useState(null);

  const availableInvoices = openInvoices ?? invoices;

  // ------------------------------------------------
  // LIST / SUMMARY
  // ------------------------------------------------

  const filteredReceipts = useMemo(() => {
    const sortedReceipts = [...receipts].sort((a, b) => {
      const dateA = Date.parse(a.createdAt || a.receivedAt || "");
      const dateB = Date.parse(b.createdAt || b.receivedAt || "");

      return (
        (Number.isFinite(dateB) ? dateB : 0) -
        (Number.isFinite(dateA) ? dateA : 0)
      );
    });

    return filterStockReceipts(sortedReceipts, search, status);
  }, [receipts, search, status]);

  const summary = useMemo(
    () => getReceiptSummary(receipts),
    [receipts]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredReceipts.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedReceipts = filteredReceipts.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatus = (value) => {
    setStatus(value);
    setPage(1);
  };

  // ------------------------------------------------
  // FORM OPENING
  // ------------------------------------------------

  const openCreate = () => {
    setEditingReceipt(null);
    setFormMode("request");
    setFormOpen(true);
  };

  const openEdit = async (receipt) => {
    if (!receipt || receipt.status !== "DRAFT") return;

    setDetailsOpen(false);
    setLoadingDetails(true);

    try {
      let fullReceipt = receipt;

      if (onFetchReceipt && receipt.id) {
        const fetchedReceipt = await onFetchReceipt(receipt.id);

        if (fetchedReceipt) fullReceipt = fetchedReceipt;
      }

      if (!Array.isArray(fullReceipt?.items)) {
        throw new Error(
          "The purchase request product lines could not be loaded. Please try again."
        );
      }

      setEditingReceipt(fullReceipt);
      setFormMode("request");
      setFormOpen(true);
    } catch (error) {
      console.error("Failed to load purchase request:", error);
      setSelectedReceipt(receipt);
      setDetailsOpen(true);
    } finally {
      setLoadingDetails(false);
    }
  };

  const openReceiving = async (receipt) => {
    if (!receipt || receipt.status !== "DRAFT") return;

    setDetailsOpen(false);
    setLoadingDetails(true);

    try {
      let fullReceipt = receipt;

      if (onFetchReceipt && receipt.id) {
        const fetchedReceipt = await onFetchReceipt(receipt.id);

        if (fetchedReceipt) fullReceipt = fetchedReceipt;
      }

      setEditingReceipt(fullReceipt);
      setFormMode("receiving");
      setFormOpen(true);
    } catch (error) {
      console.error("Failed to load purchase request for receiving:", error);
      setSelectedReceipt(receipt);
      setDetailsOpen(true);
    } finally {
      setLoadingDetails(false);
    }
  };

  // ------------------------------------------------
  // DETAILS
  // ------------------------------------------------

  const handleView = async (receipt) => {
    setLoadingDetails(true);
    setSelectedReceipt(receipt);
    setDetailsOpen(true);

    try {
      if (onFetchReceipt && receipt.id) {
        const fullReceipt = await onFetchReceipt(receipt.id);

        if (fullReceipt) setSelectedReceipt(fullReceipt);
      }
    } catch {
      // Keep the list receipt visible if detail loading fails.
    } finally {
      setLoadingDetails(false);
    }
  };

  // ------------------------------------------------
  // DELETE DRAFT
  // ------------------------------------------------

  const handleDelete = async (receipt) => {
    if (
      !receipt?.id ||
      receipt.status !== "DRAFT" ||
      !onDelete
    ) {
      return;
    }

    try {
      await onDelete(receipt.id);

      setPendingInvoiceLinks((current) => {
        const updated = { ...current };
        delete updated[receipt.id];
        return updated;
      });

      setDetailsOpen(false);
      setSelectedReceipt(null);
      setEditingReceipt(null);
      setFormOpen(false);

      return true;
    } catch (error) {
      console.error("Failed to delete draft purchase request:", error);
      throw error;
    }
  };

  // ------------------------------------------------
  // PURCHASE REQUEST DOWNLOAD
  // ------------------------------------------------

  const handleDownloadRequest = async (receipt) => {
    try {
      let fullReceipt = receipt;

      if (onFetchReceipt && receipt?.id) {
        const fetchedReceipt = await onFetchReceipt(receipt.id);

        if (fetchedReceipt) fullReceipt = fetchedReceipt;
      }

      downloadPurchaseRequest(fullReceipt);
    } catch (error) {
      console.error("Failed to download purchase request:", error);
    }
  };

  // ------------------------------------------------
  // INVOICE LINK HELPERS
  // ------------------------------------------------

  const clearPendingInvoiceLink = (receiptId) => {
    setPendingInvoiceLinks((current) => {
      const updated = { ...current };
      delete updated[receiptId];
      return updated;
    });
  };

  const getInvoiceIdForReceipt = (receipt, receiptId = null) => {
    const id = receiptId || receipt?.id;

    if (!id) return null;

    // First check the pending invoice link created during receiving.
    if (
      Object.prototype.hasOwnProperty.call(
        pendingInvoiceLinks,
        id
      )
    ) {
      return pendingInvoiceLinks[id] || null;
    }

    // Then check the receipt currently held by the dialog.
    if (receipt?.supplierInvoiceId) {
      return receipt.supplierInvoiceId;
    }

    // Finally check the latest receipt from the list.
    const latestReceipt = receipts.find(
      (item) => String(item.id) === String(id)
    );

    return latestReceipt?.supplierInvoiceId || null;
  };

  // ------------------------------------------------
  // POSTING
  // ------------------------------------------------

  const openPost = (receipt) => {
    if (!receipt?.id) return;

    const invoiceId = getInvoiceIdForReceipt(
      receipt,
      receipt.id
    );

    const receiptWithInvoice = {
      ...receipt,
      supplierInvoiceId:
        invoiceId || receipt.supplierInvoiceId || null,
    };

    setDetailsOpen(false);
    setReceiptToPost(receiptWithInvoice);
    setPostOpen(true);
  };

  // ------------------------------------------------
  // SAVE REQUEST / DELIVERY
  // ------------------------------------------------

  const handleSave = async (payload, metadata = {}) => {
    const isReceiving = metadata?.mode === "receiving";

    if (editingReceipt?.id) {
      const receiptId = editingReceipt.id;

      const result = await onUpdate?.(receiptId, payload);

      if (isReceiving) {
        const supplierInvoiceId =
          metadata?.supplierInvoiceId || null;

        setPendingInvoiceLinks((current) => ({
          ...current,
          [receiptId]: supplierInvoiceId,
        }));

        setEditingReceipt((current) =>
          current?.id === receiptId
            ? { ...current, ...payload, supplierInvoiceId }
            : current
        );

        setReceiptToPost((current) =>
          current?.id === receiptId
            ? { ...current, ...payload, supplierInvoiceId }
            : current
        );

        setSelectedReceipt((current) =>
          current?.id === receiptId
            ? { ...current, ...payload, supplierInvoiceId }
            : current
        );
      }

      return result;
    }

    const result = await onCreate?.(payload);

    const receiptId = extractReceiptId(result);
    const supplierInvoiceId = metadata?.supplierInvoiceId || null;

    if (receiptId && isReceiving) {
      setPendingInvoiceLinks((current) => ({
        ...current,
        [receiptId]: supplierInvoiceId,
      }));
    }

    return result;
  };

  // ------------------------------------------------
  // BULK SAVE REQUEST + RECEIVING DETAILS
  // ------------------------------------------------

  const handleBulkSave = async (
    createPayload,
    updatePayload,
    metadata = {}
  ) => {
    if (!onCreate || !onUpdate) {
      throw new Error(
        "Bulk stock receiving is not fully configured."
      );
    }

    const supplierInvoiceId =
      metadata?.supplierInvoiceId || null;

    if (!supplierInvoiceId) {
      throw new Error(
        "Please select a supplier invoice before saving the bulk receipt."
      );
    }

    const requestSupplierId = createPayload?.supplierId;
    const receivingSupplierId = updatePayload?.supplierId;

    if (
      requestSupplierId &&
      receivingSupplierId &&
      requestSupplierId !== receivingSupplierId
    ) {
      throw new Error(
        "The supplier on the purchase request does not match the receiving supplier."
      );
    }

    const supplierId = requestSupplierId || receivingSupplierId;

    const knownInvoices = [
      ...new Map(
        [...(invoices || []), ...(availableInvoices || [])]
          .filter((invoice) => invoice?.id)
          .map((invoice) => [invoice.id, invoice])
      ).values(),
    ];

    const selectedInvoice = knownInvoices.find(
      (invoice) =>
        String(invoice.id) === String(supplierInvoiceId)
    );

    if (
      selectedInvoice &&
      supplierId &&
      String(selectedInvoice.supplierId) !== String(supplierId)
    ) {
      throw new Error(
        "The selected invoice belongs to a different supplier."
      );
    }

    if (
      selectedInvoice?.status &&
      selectedInvoice.status !== "OPEN"
    ) {
      throw new Error(
        "The selected supplier invoice is no longer open. Please select an open invoice."
      );
    }

    // Reuse the existing draft when retrying a failed update.
    let receiptId = metadata?.receiptId || null;

    if (!receiptId) {
      const createdReceipt = await onCreate(createPayload);

      receiptId = extractReceiptId(createdReceipt);

      if (!receiptId) {
        throw new Error(
          "The purchase request was created, but its receipt ID could not be identified."
        );
      }
    }

    // Store the invoice association before updating receiving details.
    setPendingInvoiceLinks((current) => ({
      ...current,
      [receiptId]: supplierInvoiceId,
    }));

    try {
      await onUpdate(receiptId, updatePayload);

      return {
        receiptId,
        supplierInvoiceId,
      };
    } catch (error) {
      console.error(
        "Bulk receiving details update failed:",
        error
      );

      // The importer uses this ID when the user retries.
      if (error && typeof error === "object") {
        error.receiptId = receiptId;
      }

      throw error;
    }
  };

  // ------------------------------------------------
  // POST RECEIPT AND ATTACH INVOICE
  // ------------------------------------------------

  const handlePost = async (receiptId) => {
    if (!receiptId) return;

    // Resolve the invoice using the ID passed by the dialog,
    // not only the potentially stale receipt object.
    const invoiceId = getInvoiceIdForReceipt(
      receiptToPost,
      receiptId
    );

    const latestReceipt =
      receipts.find(
        (item) => String(item.id) === String(receiptId)
      ) || receiptToPost;

    const alreadyPosted = latestReceipt?.status === "POSTED";

    try {
      if (!invoiceId) {
        throw new Error(
          "The supplier invoice linked to this receipt could not be found. Please reopen the receipt and select its invoice."
        );
      }

      if (alreadyPosted) {
        if (!onAttachReceipt) {
          throw new Error(
            "Invoice attachment is not available. Please try again."
          );
        }

        await onAttachReceipt(invoiceId, receiptId);

        clearPendingInvoiceLink(receiptId);

        setPostOpen(false);
        setReceiptToPost(null);

        return;
      }

      const result = await onPost?.(receiptId, invoiceId);

      if (result?.invoiceAttached === false) {
        setReceiptToPost((current) =>
          current
            ? {
                ...current,
                status: "POSTED",
                supplierInvoiceId: invoiceId,
              }
            : current
        );

        return;
      }

      clearPendingInvoiceLink(receiptId);

      setPostOpen(false);
      setReceiptToPost(null);
    } catch (error) {
      console.error(
        "Failed to post or attach stock receipt:",
        error
      );
    }
  };

  // ------------------------------------------------
  // SELECTED SUPPLIER INVOICE
  // ------------------------------------------------

  const selectedSupplierInvoice = useMemo(() => {
    if (!receiptToPost?.id) return null;

    const invoiceId = getInvoiceIdForReceipt(
      receiptToPost,
      receiptToPost.id
    );

    if (!invoiceId) return null;

    return (
      invoices.find(
        (invoice) => String(invoice.id) === String(invoiceId)
      ) ||
      availableInvoices.find(
        (invoice) => String(invoice.id) === String(invoiceId)
      ) ||
      null
    );
  }, [
    receiptToPost,
    pendingInvoiceLinks,
    invoices,
    availableInvoices,
    receipts,
  ]);

  // ------------------------------------------------
  // BATCH PRICE MANAGEMENT
  // ------------------------------------------------

  const handleManagePrices = ({ receipt, item, batch }) => {
    if (!canManagePrices || !batch?.id) return;

    setSelectedBatch({
      id: batch.id,
      batchNumber: batch.batchNumber || item.batchNumber,
      status: batch.status,
      productName: getProductName(item),
      sku: item.product?.sku || item.sku || "",
      receiptId: receipt.id,
    });

    setDetailsOpen(false);
    setBatchSelectorOpen(false);
    setPriceDialogOpen(true);
  };

  // ------------------------------------------------
  // LOAD RECEIPT BATCHES FOR SELECTION
  // ------------------------------------------------

  const handleManageReceiptPrices = async (receipt) => {
    if (!canManagePrices || !receipt?.id) return;

    try {
      let fullReceipt = receipt;

      if (onFetchReceipt) {
        const fetchedReceipt = await onFetchReceipt(receipt.id);

        if (fetchedReceipt) fullReceipt = fetchedReceipt;
      }

      const eligibleItems = (fullReceipt.items || []).filter(
        (item) =>
          item.productBatch?.id &&
          item.productBatch.status === "ACTIVE"
      );

      if (eligibleItems.length === 0) {
        console.warn(
          "No active product batches found in this receipt."
        );
        return;
      }

      if (eligibleItems.length === 1) {
        const item = eligibleItems[0];

        handleManagePrices({
          receipt: fullReceipt,
          item,
          batch: item.productBatch,
        });

        return;
      }

      setReceiptForBatchSelection(fullReceipt);
      setBatchSelectorOpen(true);
    } catch (error) {
      console.error("Failed to load receipt batches:", error);
    }
  };

  // ------------------------------------------------
  // PRICE DIALOG
  // ------------------------------------------------

  const handlePriceDialogChange = (nextOpen) => {
    setPriceDialogOpen(nextOpen);

    if (!nextOpen) setSelectedBatch(null);
  };

  const handleBatchSelectorChange = (nextOpen) => {
    setBatchSelectorOpen(nextOpen);

    if (!nextOpen) setReceiptForBatchSelection(null);
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
              <Package size={20} />
            </div>

            <div>
              <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
                Stock Receiving
              </h1>

              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                Create purchase requests, record supplier deliveries,
                and add verified stock to your pharmacy.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* RECEIVING MODE SELECTOR */}

      <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
            Choose receiving method
          </h2>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Receive stock manually or import supplier documents
            and review the extracted information.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setReceivingMode("MANUAL")}
            aria-pressed={receivingMode === "MANUAL"}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
              receivingMode === "MANUAL"
                ? "border-green-600 bg-green-50 ring-1 ring-green-600 dark:border-green-500 dark:bg-green-950/30"
                : "border-gray-200 bg-white hover:border-green-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                receivingMode === "MANUAL"
                  ? "bg-green-700 text-white"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
              }`}
            >
              <PencilLine size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  Manual receiving
                </span>

                {receivingMode === "MANUAL" && (
                  <CheckCircle2
                    size={16}
                    className="text-green-700 dark:text-green-400"
                  />
                )}
              </div>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                Create purchase requests and enter supplier
                delivery details using the existing form.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setReceivingMode("BULK")}
            aria-pressed={receivingMode === "BULK"}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
              receivingMode === "BULK"
                ? "border-green-600 bg-green-50 ring-1 ring-green-600 dark:border-green-500 dark:bg-green-950/30"
                : "border-gray-200 bg-white hover:border-green-300 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:hover:bg-gray-800"
            }`}
          >
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                receivingMode === "BULK"
                  ? "bg-green-700 text-white"
                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
              }`}
            >
              <FileUp size={19} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                  Bulk import
                </span>

                {receivingMode === "BULK" && (
                  <CheckCircle2
                    size={16}
                    className="text-green-700 dark:text-green-400"
                  />
                )}
              </div>

              <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                Upload Excel or supplier PDF documents,
                extract product information, and review before receiving.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* BULK IMPORT */}

      {receivingMode === "BULK" && (
        <StockReceiptBulkImport
          products={products}
          suppliers={suppliers}
          invoices={invoices}
          openInvoices={availableInvoices}
          onPreviewImport={onPreviewImport}
          onSave={handleBulkSave}
          onCreateInvoice={onCreateInvoice}
          onFindInvoiceByReference={onFindInvoiceByReference}
          onCancel={() => setReceivingMode("MANUAL")}
          isSaving={isSaving || isCreatingInvoice}
        />
      )}

      {/* MANUAL RECEIVING CONTENT */}

      {receivingMode === "MANUAL" && (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800"
            >
              <Plus size={17} />
              New purchase request
            </button>
          </div>

          {/* SUMMARY CARDS */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              label="Total receipts"
              value={summary.total}
              icon={<FileText size={19} />}
              color="green"
            />

            <SummaryCard
              label="Draft requests"
              value={summary.drafts}
              icon={<ClipboardList size={19} />}
              color="amber"
            />

            <SummaryCard
              label="Posted receipts"
              value={summary.posted}
              icon={<CheckCircle2 size={19} />}
              color="blue"
            />

            <SummaryCard
              label="Recorded invoice value"
              value={formatCurrency(summary.value)}
              icon={<Wallet size={19} />}
              color="purple"
            />
          </div>

          {/* RECEIPT LIST */}

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
            <div className="border-b border-gray-200 p-4 dark:border-gray-800 sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                    Purchase requests and receipt history
                  </h2>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Manage supplier requests, inspect deliveries,
                    and track posted stock receipts.
                  </p>
                </div>

                <div className="w-full lg:max-w-sm">
                  <SearchInput
                    value={search}
                    onChange={handleSearch}
                    placeholder="Search receipt or supplier..."
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  { value: "ALL", label: "All receipts" },
                  { value: "DRAFT", label: "Draft requests" },
                  { value: "POSTED", label: "Posted" },
                ].map((filter) => {
                  const active = status === filter.value;

                  return (
                    <button
                      key={filter.value}
                      type="button"
                      onClick={() => handleStatus(filter.value)}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-green-700 text-white"
                          : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`}
                    >
                      {filter.label}

                      {filter.value === "ALL" && (
                        <span className="ml-1.5 opacity-75">
                          {summary.total}
                        </span>
                      )}

                      {filter.value === "DRAFT" && (
                        <span className="ml-1.5 opacity-75">
                          {summary.drafts}
                        </span>
                      )}

                      {filter.value === "POSTED" && (
                        <span className="ml-1.5 opacity-75">
                          {summary.posted}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {error ? (
              <div className="px-5 py-14 text-center">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  Unable to load stock receipts
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {error.message || "Please try again."}
                </p>

                {onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    className="mt-4 rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
                  >
                    Try again
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="p-3 sm:p-4">
                  <StockReceiptTable
                    receipts={paginatedReceipts}
                    isLoading={isLoading}
                    canManagePrices={canManagePrices}
                    onView={handleView}
                    onPost={openPost}
                    onManagePrices={handleManageReceiptPrices}
                  />
                </div>

                {!isLoading && filteredReceipts.length > 0 && (
                  <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Showing{" "}
                      {(currentPage - 1) * PAGE_SIZE + 1}–
                      {Math.min(
                        currentPage * PAGE_SIZE,
                        filteredReceipts.length
                      )}{" "}
                      of {filteredReceipts.length} receipts
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() =>
                          setPage((current) => current - 1)
                        }
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        aria-label="Previous page"
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <span className="min-w-16 text-center text-xs font-medium text-gray-600 dark:text-gray-300">
                        {currentPage} / {totalPages}
                      </span>

                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() =>
                          setPage((current) => current + 1)
                        }
                        className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        aria-label="Next page"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </>
      )}

      {/* CREATE / EDIT / RECEIVE FORM */}

      <StockReceiptForm
        open={formOpen}
        onOpenChange={setFormOpen}
        receipt={editingReceipt}
        mode={formMode}
        suppliers={suppliers}
        products={products}
        invoices={availableInvoices}
        onSubmit={handleSave}
        isSubmitting={isSaving}
        onCreateSupplier={onCreateSupplier}
        onCreateInvoice={onCreateInvoice}
        onFindInvoiceByReference={onFindInvoiceByReference}
        onReopenInvoice={onReopenInvoice}
        isCreatingSupplier={isCreatingSupplier}
        isCreatingInvoice={isCreatingInvoice}
      />

      {/* RECEIPT DETAILS */}

      <StockReceiptDetails
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        receipt={selectedReceipt}
        onEdit={openEdit}
        onRecordDelivery={openReceiving}
        onDownloadRequest={handleDownloadRequest}
        onPost={openPost}
        canManagePrices={canManagePrices}
        onManagePrices={handleManagePrices}
        onDelete={handleDelete}
        isDeleting={isDeleting}
      />

      {loadingDetails && detailsOpen && (
        <div className="fixed bottom-5 right-5 z-[120] rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs text-gray-600 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
          Loading receipt details...
        </div>
      )}

      {/* POST / ATTACH CONFIRMATION */}

      <PostStockReceiptDialog
        open={postOpen}
        onOpenChange={setPostOpen}
        receipt={receiptToPost}
        supplierInvoice={selectedSupplierInvoice}
        onConfirm={handlePost}
        isPosting={isPosting || isAttachingInvoice}
      />

      {/* BATCH SELECTOR */}

      <BatchPriceSelectorDialog
        open={batchSelectorOpen}
        onOpenChange={handleBatchSelectorChange}
        receipt={receiptForBatchSelection}
        onSelectBatch={({ receipt, item, batch }) => {
          handleManagePrices({ receipt, item, batch });
        }}
      />

      {/* BATCH PRICE MANAGEMENT */}

      <BatchPriceManagementDialog
        open={priceDialogOpen}
        onOpenChange={handlePriceDialogChange}
        batch={selectedBatch}
        onUpdated={onPricesUpdated}
      />
    </div>
  );
}

// --------------------------------------------------
// SUMMARY CARD
// --------------------------------------------------

function SummaryCard({ label, value, icon, color }) {
  const colors = {
    green:
      "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400",
    amber:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
    blue:
      "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400",
    purple:
      "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400",
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {label}
        </p>

        <span className={`rounded-xl p-2 ${colors[color]}`}>
          {icon}
        </span>
      </div>

      <p className="mt-3 break-words text-xl font-bold text-gray-900 dark:text-white">
        {value}
      </p>
    </div>
  );
}
