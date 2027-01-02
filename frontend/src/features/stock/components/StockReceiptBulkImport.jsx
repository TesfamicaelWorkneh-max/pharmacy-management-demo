
"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FileUp,
  LoaderCircle,
  RefreshCw,
  Upload,
  X,
  Search,
  Plus,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SUPPORTED_EXTENSIONS = [".xlsx", ".xls", ".pdf"];

const initialFinancials = {
  supplierId: "",
  supplierInvoiceNumber: "",
  receivedAt: new Date().toISOString().slice(0, 10),
  vatAmount: "0",
  transportationCost: "0",
  otherCharges: "0",
  discountAmount: "0",
};

const normalizeDate = (value) => {
  if (!value) return null;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  const text = String(value).trim();

  if (!text) return null;

  if (/^\d{4}-\d{2}-\d{2}/.test(text)) {
    return text.slice(0, 10);
  }

  const parsed = new Date(text);

  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toISOString().slice(0, 10);
};

const getReceiptId = (result) =>
  result?.receipt?.id ??
  result?.data?.receipt?.id ??
  result?.data?.id ??
  result?.id ??
  null;

const getInvoice = (result) =>
  result?.invoice ??
  result?.data?.invoice ??
  result?.data ??
  result ??
  null;

const getInvoiceId = (result) => {
  const invoice = getInvoice(result);

  return invoice?.id ?? result?.invoiceId ?? null;
};

const getInvoiceNumber = (invoice) =>
  invoice?.supplierInvoiceNumber ??
  invoice?.invoiceNumber ??
  invoice?.referenceNumber ??
  invoice?.number ??
  "";

const getInvoiceLabel = (invoice) => {
  const number = getInvoiceNumber(invoice);

  return number
    ? `${number}${invoice.status ? ` · ${invoice.status}` : ""}`
    : `Invoice ${String(invoice.id).slice(0, 8)}`;
};

const isOpenInvoice = (invoice) =>
  invoice &&
  invoice.status === "OPEN" &&
  !invoice.isVoided &&
  !invoice.voidedAt;

const normalizeMatchText = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const getSupplierName = (supplier) =>
  supplier?.name ||
  supplier?.companyName ||
  supplier?.supplierName ||
  "";

const getExtractedSupplierName = (preview) => {
  const candidates = [
    preview?.supplierName,
    preview?.extraction?.supplierName,
    preview?.metadata?.supplierName,
    preview?.document?.supplierName,
  ];

  const value = candidates.find(
    (candidate) =>
      typeof candidate === "string" && candidate.trim()
  );

  return value?.trim() || "";
};

const getExtractedInvoiceNumber = (preview) => {
  const candidates = [
    preview?.supplierInvoiceNumber,
    preview?.invoiceNumber,
    preview?.extraction?.supplierInvoiceNumber,
    preview?.extraction?.invoiceNumber,
    preview?.metadata?.supplierInvoiceNumber,
    preview?.metadata?.invoiceNumber,
    preview?.document?.supplierInvoiceNumber,
    preview?.document?.invoiceNumber,
  ];

  const value = candidates.find(
    (candidate) =>
      typeof candidate === "string" && candidate.trim()
  );

  return value?.trim() || "";
};

const getProductUnits = (product) =>
  product?.units ??
  product?.productUnits ??
  product?.product?.units ??
  [];

const getPurchasableUnits = (product) =>
  getProductUnits(product).filter(
    (unit) => unit.isActive !== false && unit.isPurchasable
  );

const getSellableUnits = (product) =>
  getProductUnits(product).filter(
    (unit) => unit.isActive !== false && unit.isSellable
  );

const getCellValue = (row, key) =>
  row?.values?.[key] ??
  row?.[key] ??
  "";

const getRowsFromPreview = (preview) => {
  const sheets = preview?.sheets || [];

  return sheets.flatMap((sheet, sheetIndex) =>
    (sheet.rows || []).map((row, rowIndex) => ({
      id: `${sheetIndex}-${rowIndex}-${row.sourceRow ?? rowIndex + 1}`,
      sheetName: sheet.name || `Sheet ${sheetIndex + 1}`,
      sourceRow: row.sourceRow ?? rowIndex + 1,
      productName: String(getCellValue(row, "productName") || ""),
      sku: String(getCellValue(row, "sku") || ""),
      barcode: String(getCellValue(row, "barcode") || ""),
      quantity: String(getCellValue(row, "quantity") ?? ""),
      unit: String(getCellValue(row, "unit") || ""),
      batchNumber: String(getCellValue(row, "batchNumber") || ""),
      expiryDate: normalizeDate(getCellValue(row, "expiryDate")) || "",
      purchasePrice: String(getCellValue(row, "purchasePrice") ?? ""),
      productId: "",
      purchaseUnitId: "",
      unitPrices: {},
      warnings: row.warnings || [],
      productMatch: row.productMatch || null,
      unitMatch: row.unitMatch || null,
    }))
  );
};

const formatMoney = (value) => {
  const number = Number(value);

  if (!Number.isFinite(number)) return "0.00";

  return number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const Field = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  min,
  step,
  disabled = false,
}) => (
  <label className="block min-w-0">
    <span className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}
    </span>

    <input
      type={type}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      required={required}
      min={min}
      step={step}
      disabled={disabled}
      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-950 dark:text-white dark:disabled:bg-gray-800"
    />
  </label>
);

const SelectField = ({
  label,
  value,
  onChange,
  options,
  placeholder = "Select...",
  required = false,
  disabled = false,
}) => (
  <label className="block min-w-0">
    <span className="mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300">
      {label}
      {required && <span className="ml-1 text-red-500">*</span>}
    </span>

    <select
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      required={required}
      disabled={disabled}
      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
    >
      <option value="">{placeholder}</option>

      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export default function StockReceiptBulkImport({
  products = [],
  suppliers = [],
  invoices = [],
  openInvoices = [],
  onPreviewImport,
  onSave,
  onCreateInvoice,
  onFindInvoiceByReference,
  onCancel,
  isSaving = false,
}) {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [rows, setRows] = useState([]);
  const [selectedSheet, setSelectedSheet] = useState("ALL");

  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [financials, setFinancials] = useState(initialFinancials);

  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [isFindingInvoice, setIsFindingInvoice] = useState(false);
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [invoiceLookupMessage, setInvoiceLookupMessage] = useState("");

  const [additionalInvoices, setAdditionalInvoices] = useState([]);
  const [retryReceiptId, setRetryReceiptId] = useState(null);

  const sheets = preview?.sheets || [];

  const visibleRows = useMemo(() => {
    if (selectedSheet === "ALL") return rows;

    return rows.filter((row) => row.sheetName === selectedSheet);
  }, [rows, selectedSheet]);

  const selectedSupplier = suppliers.find(
    (supplier) => supplier.id === financials.supplierId
  );

  const allAvailableInvoices = useMemo(() => {
    const combined = [
      ...(invoices || []),
      ...(openInvoices || []),
      ...(additionalInvoices || []),
    ];

    const unique = new Map();

    for (const invoice of combined) {
      if (!invoice?.id) continue;

      unique.set(invoice.id, invoice);
    }

    return Array.from(unique.values());
  }, [invoices, openInvoices, additionalInvoices]);

  const supplierInvoices = useMemo(
    () =>
      allAvailableInvoices.filter(
        (invoice) =>
          invoice.supplierId === financials.supplierId &&
          isOpenInvoice(invoice)
      ),
    [allAvailableInvoices, financials.supplierId]
  );

  const selectedInvoice = supplierInvoices.find(
    (invoice) => invoice.id === selectedInvoiceId
  );

  const updateFinancial = (key, value) => {
    setFinancials((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const updateRow = (rowId, changes) => {
    setRows((current) =>
      current.map((row) =>
        row.id === rowId ? { ...row, ...changes } : row
      )
    );
  };

  const updateUnitPrice = (rowId, unitId, value) => {
    setRows((current) =>
      current.map((row) =>
        row.id === rowId
          ? {
              ...row,
              unitPrices: {
                ...row.unitPrices,
                [unitId]: value,
              },
            }
          : row
      )
    );
  };

  const resetImport = () => {
    setFile(null);
    setPreview(null);
    setRows([]);
    setSelectedSheet("ALL");
    setFinancials(initialFinancials);
    setSelectedInvoiceId("");
    setInvoiceLookupMessage("");
    setAdditionalInvoices([]);
    setRetryReceiptId(null);
    setIsFindingInvoice(false);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Find an exact active supplier name match.
  // We deliberately avoid fuzzy matching to prevent selecting the wrong supplier.
  const findMatchingSupplier = (extractedName) => {
    const normalizedExtractedName = normalizeMatchText(extractedName);

    if (!normalizedExtractedName) return null;

    const activeSuppliers = suppliers.filter(
      (supplier) => supplier.isActive !== false
    );

    const matches = activeSuppliers.filter((supplier) => {
      const registeredNames = [
        supplier.name,
        supplier.companyName,
        supplier.supplierName,
      ]
        .map(normalizeMatchText)
        .filter(Boolean);

      return registeredNames.includes(normalizedExtractedName);
    });

    // Only automatically select when exactly one supplier matches.
    return matches.length === 1 ? matches[0] : null;
  };

  // Shared invoice lookup. It accepts explicit arguments so it can
  // safely run immediately after selecting a supplier without relying
  // on potentially stale React state.
  const findInvoiceForSupplier = async (
    supplierId,
    invoiceNumber,
    { showToast = true } = {}
  ) => {
    const normalizedInvoiceNumber = String(invoiceNumber || "").trim();

    if (!supplierId || !normalizedInvoiceNumber) return null;

    setIsFindingInvoice(true);
    setSelectedInvoiceId("");
    setInvoiceLookupMessage("");

    try {
      const localMatch = allAvailableInvoices.find(
        (invoice) =>
          invoice.supplierId === supplierId &&
          isOpenInvoice(invoice) &&
          normalizeMatchText(getInvoiceNumber(invoice)) ===
            normalizeMatchText(normalizedInvoiceNumber)
      );

      if (localMatch) {
        setSelectedInvoiceId(localMatch.id);
        setInvoiceLookupMessage("Matching open invoice found.");

        if (showToast) {
          toast.success("Matching supplier invoice found.");
        }

        return localMatch;
      }

      if (!onFindInvoiceByReference) {
        setInvoiceLookupMessage(
          "No matching open invoice was found in the loaded invoices. You can create a new invoice."
        );

        if (showToast) {
          toast.warning(
            "No matching open invoice found. You can create a new invoice."
          );
        }

        return null;
      }

      const result = await onFindInvoiceByReference(
        supplierId,
        normalizedInvoiceNumber
      );

      const invoice = getInvoice(result);

      if (
        !invoice?.id ||
        invoice.supplierId !== supplierId ||
        !isOpenInvoice(invoice)
      ) {
        setInvoiceLookupMessage(
          "No matching open invoice was found for this supplier. You can create a new invoice."
        );

        if (showToast) {
          toast.warning(
            "No matching open invoice found. You can create a new invoice."
          );
        }

        return null;
      }

      setAdditionalInvoices((current) => [
        ...current.filter((item) => item.id !== invoice.id),
        invoice,
      ]);

      setSelectedInvoiceId(invoice.id);
      setInvoiceLookupMessage("Matching open invoice found.");

      if (showToast) {
        toast.success("Matching supplier invoice found.");
      }

      return invoice;
    } catch (error) {
      console.error("Supplier invoice lookup failed:", error);

      setInvoiceLookupMessage(
        error?.message || "Could not look up the supplier invoice."
      );

      if (showToast) {
        toast.error(
          error?.message || "Could not look up the supplier invoice."
        );
      }

      return null;
    } finally {
      setIsFindingInvoice(false);
    }
  };

  const handleSupplierChange = async (supplierId) => {
    // Preserve the extracted invoice number when the manager changes
    // the supplier manually.
    const invoiceNumber = financials.supplierInvoiceNumber.trim();

    setFinancials((current) => ({
      ...current,
      supplierId,
    }));

    setSelectedInvoiceId("");
    setInvoiceLookupMessage("");

    if (supplierId && invoiceNumber) {
      await findInvoiceForSupplier(supplierId, invoiceNumber);
    }
  };

  const handleInvoiceNumberChange = (value) => {
    updateFinancial("supplierInvoiceNumber", value);
    setSelectedInvoiceId("");
    setInvoiceLookupMessage("");
  };

  const handleFileChange = async (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    const extension = selectedFile.name
      .slice(selectedFile.name.lastIndexOf("."))
      .toLowerCase();

    if (!SUPPORTED_EXTENSIONS.includes(extension)) {
      toast.error(
        "Only Excel (.xlsx, .xls) and PDF files are supported."
      );
      event.target.value = "";
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      toast.error("File size must not exceed 10 MB.");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
    setPreview(null);
    setRows([]);
    setSelectedInvoiceId("");
    setInvoiceLookupMessage("");
    setIsParsing(true);

    try {
      const result = await onPreviewImport(selectedFile);

      if (!result || typeof result !== "object") {
        throw new Error("The document could not be parsed.");
      }

      setPreview(result);

      const extractedRows = getRowsFromPreview(result);

      setRows(extractedRows);

      const extractedInvoiceNumber =
        getExtractedInvoiceNumber(result);

      const extractedSupplierName =
        getExtractedSupplierName(result);

      const matchedSupplier = findMatchingSupplier(
        extractedSupplierName
      );

      setFinancials((current) => ({
        ...current,
        supplierId: matchedSupplier?.id || "",
        supplierInvoiceNumber: extractedInvoiceNumber,
      }));

      if (matchedSupplier) {
        toast.success(
          `Supplier matched: ${getSupplierName(matchedSupplier)}`
        );

        if (extractedInvoiceNumber) {
          await findInvoiceForSupplier(
            matchedSupplier.id,
            extractedInvoiceNumber,
            { showToast: false }
          );
        }
      } else if (extractedSupplierName) {
        toast.warning(
          `Supplier "${extractedSupplierName}" was not matched. Please select the registered supplier manually.`
        );
      } else {
        toast.warning(
          "Supplier name could not be extracted. Please select the supplier manually."
        );
      }

      if (extractedRows.length === 0) {
        toast.warning(
          "The document was uploaded, but no structured product rows were found."
        );
      } else {
        toast.success(
          `${extractedRows.length} row(s) extracted. Please review before saving.`
        );
      }
    } catch (error) {
      console.error("Stock receipt import failed:", error);

      toast.error(
        error?.message || "Failed to process the uploaded document."
      );

      setFile(null);
      setPreview(null);
      setRows([]);
      setFinancials(initialFinancials);
      event.target.value = "";
    } finally {
      setIsParsing(false);
    }
  };

  const handleFindInvoice = async () => {
    const supplierId = financials.supplierId;
    const invoiceNumber = financials.supplierInvoiceNumber.trim();

    if (!supplierId) {
      toast.error("Select a supplier before looking up an invoice.");
      return;
    }

    if (!invoiceNumber) {
      toast.error("Enter the supplier invoice number first.");
      return;
    }

    await findInvoiceForSupplier(supplierId, invoiceNumber);
  };

  const handleCreateInvoice = async () => {
    const supplierId = financials.supplierId;
    const invoiceNumber = financials.supplierInvoiceNumber.trim();

    if (!supplierId) {
      toast.error("Select a supplier before creating an invoice.");
      return;
    }

    if (!invoiceNumber) {
      toast.error("Enter the supplier invoice number first.");
      return;
    }

    if (!onCreateInvoice) {
      toast.error("Invoice creation is not configured.");
      return;
    }

    const existingInvoice = allAvailableInvoices.find(
      (invoice) =>
        invoice.supplierId === supplierId &&
        isOpenInvoice(invoice) &&
        normalizeMatchText(getInvoiceNumber(invoice)) ===
          normalizeMatchText(invoiceNumber)
    );

    if (existingInvoice) {
      setSelectedInvoiceId(existingInvoice.id);
      setInvoiceLookupMessage("Existing open invoice selected.");
      toast.success("The existing invoice has been selected.");
      return;
    }

    setIsCreatingInvoice(true);

    try {
      const result = await onCreateInvoice({
        supplierId,
        supplierInvoiceNumber: invoiceNumber,
      });

      const invoiceId = getInvoiceId(result);
      const returnedInvoice = getInvoice(result);

      if (!invoiceId) {
        throw new Error(
          "The invoice may have been created, but its ID could not be identified."
        );
      }

      const invoiceToKeep = {
        ...(returnedInvoice || {}),
        id: invoiceId,
        supplierId: returnedInvoice?.supplierId || supplierId,
        supplierInvoiceNumber:
          getInvoiceNumber(returnedInvoice) || invoiceNumber,
        status: returnedInvoice?.status || "OPEN",
      };

      if (invoiceToKeep.supplierId !== supplierId) {
        throw new Error(
          "The created invoice belongs to a different supplier."
        );
      }

      if (!isOpenInvoice(invoiceToKeep)) {
        throw new Error(
          "The created invoice is not open and cannot be used for this receipt."
        );
      }

      setAdditionalInvoices((current) => [
        ...current.filter((item) => item.id !== invoiceToKeep.id),
        invoiceToKeep,
      ]);

      setSelectedInvoiceId(invoiceId);
      setInvoiceLookupMessage("New supplier invoice created and selected.");

      toast.success("Supplier invoice created and selected.");
    } catch (error) {
      console.error("Supplier invoice creation failed:", error);

      toast.error(
        error?.message || "Could not create the supplier invoice."
      );
    } finally {
      setIsCreatingInvoice(false);
    }
  };

  const validateRows = () => {
    if (!financials.supplierId) {
      toast.error("Please select a supplier.");
      return false;
    }

    if (!financials.supplierInvoiceNumber.trim()) {
      toast.error("Please enter the supplier invoice number.");
      return false;
    }

    if (!selectedInvoiceId) {
      toast.error(
        "Find or create the supplier invoice and select it before saving."
      );
      return false;
    }

    if (!selectedInvoice) {
      toast.error(
        "The selected invoice is not available in the current supplier invoice list. Find it again."
      );
      return false;
    }

    if (selectedInvoice.supplierId !== financials.supplierId) {
      toast.error(
        "The selected invoice does not belong to the selected supplier."
      );
      return false;
    }

    if (!isOpenInvoice(selectedInvoice)) {
      toast.error("Only an open supplier invoice can be selected.");
      return false;
    }

    if (!financials.receivedAt) {
      toast.error("Please select the received date.");
      return false;
    }

    if (!rows.length) {
      toast.error("There are no extracted rows to import.");
      return false;
    }

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const rowLabel = `Row ${row.sourceRow}`;

      if (!row.productId) {
        toast.error(`${rowLabel}: Select a matching product.`);
        return false;
      }

      if (!row.purchaseUnitId) {
        toast.error(`${rowLabel}: Select a purchase unit.`);
        return false;
      }

      if (
        !Number.isFinite(Number(row.quantity)) ||
        Number(row.quantity) <= 0
      ) {
        toast.error(`${rowLabel}: Enter a valid quantity.`);
        return false;
      }

      if (!row.batchNumber.trim()) {
        toast.error(`${rowLabel}: Enter the batch number.`);
        return false;
      }

      if (
        !Number.isFinite(Number(row.purchasePrice)) ||
        Number(row.purchasePrice) <= 0
      ) {
        toast.error(`${rowLabel}: Enter a valid purchase price.`);
        return false;
      }

      const product = products.find(
        (item) => item.id === row.productId
      );

      const purchasableUnits = getPurchasableUnits(product);
      const sellableUnits = getSellableUnits(product);

      if (
        !purchasableUnits.some(
          (unit) => unit.id === row.purchaseUnitId
        )
      ) {
        toast.error(
          `${rowLabel}: The selected purchase unit is not an active purchasable unit.`
        );
        return false;
      }

      if (!sellableUnits.length) {
        toast.error(
          `${rowLabel}: The selected product has no active sellable units.`
        );
        return false;
      }

      for (const unit of sellableUnits) {
        const price = Number(row.unitPrices[unit.id]);

        if (!Number.isFinite(price) || price <= 0) {
          toast.error(
            `${rowLabel}: Enter a selling price for ${unit.name}.`
          );
          return false;
        }
      }
    }

    const financialValues = [
      ["VAT", financials.vatAmount],
      ["Transportation", financials.transportationCost],
      ["Other charges", financials.otherCharges],
      ["Discount", financials.discountAmount],
    ];

    for (const [label, value] of financialValues) {
      if (!Number.isFinite(Number(value)) || Number(value) < 0) {
        toast.error(`${label} must be a valid non-negative amount.`);
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (isSubmitting || isSaving || isCreatingInvoice) return;

    if (!validateRows()) return;

    if (!onSave) {
      toast.error("Bulk receiving save is not configured.");
      return;
    }

    setIsSubmitting(true);

    try {
      const purchaseRequestItems = rows.map((row) => ({
        productId: row.productId,
        requestedQuantity: Number(row.quantity),
        purchaseUnitId: row.purchaseUnitId,
        notes: `Imported from ${file?.name || "supplier document"}; source row ${row.sourceRow}.`,
      }));

      const createPayload = {
        supplierId: financials.supplierId,
        items: purchaseRequestItems,
      };

      const receivingItems = rows.map((row) => ({
        productId: row.productId,
        requestedQuantity: Number(row.quantity),
        receivedQuantity: Number(row.quantity),
        purchaseUnitId: row.purchaseUnitId,
        batchNumber: row.batchNumber.trim(),
        expiryDate: row.expiryDate
          ? normalizeDate(row.expiryDate)
          : null,
        purchasePricePerPurchaseUnit: Number(row.purchasePrice),

        unitPrices: Object.entries(row.unitPrices).map(
          ([productUnitId, sellingPrice]) => ({
            productUnitId,
            sellingPrice: Number(sellingPrice),
          })
        ),
      }));

      const updatePayload = {
        supplierId: financials.supplierId,
        supplierInvoiceNumber:
          financials.supplierInvoiceNumber.trim(),
        receivedAt: new Date(
          `${financials.receivedAt}T12:00:00`
        ).toISOString(),
        vatAmount: Number(financials.vatAmount || 0),
        transportationCost: Number(
          financials.transportationCost || 0
        ),
        otherCharges: Number(financials.otherCharges || 0),
        discountAmount: Number(
          financials.discountAmount || 0
        ),
        items: receivingItems,
      };

      await onSave(createPayload, updatePayload, {
        supplierInvoiceId: selectedInvoiceId,
        receiptId: retryReceiptId,
      });

      toast.success(
        "Bulk import saved. Review the draft receipt before posting stock."
      );

      resetImport();
      onCancel?.();
    } catch (error) {
      console.error("Bulk receiving save failed:", error);

      if (error?.receiptId) {
        setRetryReceiptId(error.receiptId);

        toast.error(
          "The draft receipt was created, but its delivery details could not be saved. Retry to update the same draft instead of creating another one."
        );
      } else {
        toast.error(
          error?.message ||
            "The bulk receiving information could not be saved."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalQuantity = rows.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0),
    0
  );

  const estimatedProductCost = rows.reduce(
    (sum, row) =>
      sum +
      (Number(row.quantity) || 0) *
        (Number(row.purchasePrice) || 0),
    0
  );

  const isBusy =
    isParsing ||
    isSubmitting ||
    isSaving ||
    isFindingInvoice ||
    isCreatingInvoice;

  return (
    <section className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 p-5 dark:border-gray-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
                <FileUp size={21} />
              </div>

              <div>
                <h2 className="font-semibold text-gray-900 dark:text-white">
                  Bulk stock receiving
                </h2>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Import supplier documents and review the extracted data.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onCancel}
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <X size={15} />
              Close importer
            </button>
          </div>
        </div>

        <div className="space-y-5 p-5">
          {!preview && (
            <div className="rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center dark:border-gray-700 dark:bg-gray-950/40">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
                {isParsing ? (
                  <LoaderCircle size={26} className="animate-spin" />
                ) : (
                  <Upload size={26} />
                )}
              </div>

              <h3 className="mt-4 font-semibold text-gray-900 dark:text-white">
                {isParsing
                  ? "Processing supplier document..."
                  : "Upload supplier document"}
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-500 dark:text-gray-400">
                Choose an Excel workbook or PDF invoice. Extracted
                information must be checked and corrected before
                creating the receipt.
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                  <FileSpreadsheet size={15} />
                  Excel
                </span>

                <span className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300">
                  <FileText size={15} />
                  PDF
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.pdf"
                onChange={handleFileChange}
                disabled={isBusy}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isParsing ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Upload size={17} />
                )}

                {isParsing ? "Processing..." : "Choose document"}
              </button>

              <p className="mt-3 text-xs text-gray-400">
                Supported: .xlsx, .xls, .pdf · Maximum 10 MB
              </p>
            </div>
          )}

          {preview && (
            <>
              <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-950/40 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400">
                    {file?.name.toLowerCase().endsWith(".pdf") ? (
                      <FileText size={19} />
                    ) : (
                      <FileSpreadsheet size={19} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                      {preview.fileName || file?.name}
                    </p>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {rows.length} extracted row(s)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetImport}
                  disabled={isBusy}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <RefreshCw size={14} />
                  Replace document
                </button>
              </div>

              {preview.requiresOcr && (
                <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />

                  <p className="text-xs leading-5">
                    This PDF does not contain enough selectable text.
                    OCR is required to extract its contents. Do not
                    proceed using incomplete extracted information.
                  </p>
                </div>
              )}

              {(preview.warnings || []).length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/30">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-800 dark:text-amber-300">
                    <AlertCircle size={17} />
                    Document extraction warnings
                  </div>

                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-700 dark:text-amber-300">
                    {preview.warnings.map((warning, index) => (
                      <li key={index}>
                        {typeof warning === "string"
                          ? warning
                          : warning.message || JSON.stringify(warning)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {sheets.length > 1 && (
                <SelectField
                  label="Workbook sheet"
                  value={selectedSheet}
                  onChange={setSelectedSheet}
                  options={[
                    { value: "ALL", label: "All sheets" },
                    ...sheets.map((sheet, index) => ({
                      value: sheet.name || `Sheet ${index + 1}`,
                      label: sheet.name || `Sheet ${index + 1}`,
                    })),
                  ]}
                />
              )}

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Imported rows
                  </p>
                  <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                    {rows.length}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-700">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Total quantity
                  </p>
                  <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                    {formatMoney(totalQuantity)}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-700 lg:col-span-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Estimated product cost
                  </p>
                  <p className="mt-1 text-lg font-bold text-gray-900 dark:text-white">
                    {formatMoney(estimatedProductCost)} ETB
                  </p>
                </div>
              </div>

              {/* SUPPLIER AND INVOICE */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Supplier and invoice information
                  </h3>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Supplier and invoice information is extracted
                    automatically when available. You can correct the
                    supplier or invoice reference manually.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <SelectField
                    label="Supplier"
                    value={financials.supplierId}
                    onChange={handleSupplierChange}
                    required
                    disabled={isBusy}
                    options={suppliers
                      .filter((supplier) => supplier.isActive !== false)
                      .map((supplier) => ({
                        value: supplier.id,
                        label:
                          getSupplierName(supplier) ||
                          "Unnamed supplier",
                      }))}
                    placeholder="Select supplier"
                  />

                  <Field
                    label="Supplier invoice number"
                    value={financials.supplierInvoiceNumber}
                    onChange={handleInvoiceNumberChange}
                    required
                    placeholder="Enter or verify invoice number"
                    disabled={!financials.supplierId || isBusy}
                  />

                  <Field
                    label="Received date"
                    type="date"
                    value={financials.receivedAt}
                    onChange={(value) =>
                      updateFinancial("receivedAt", value)
                    }
                    required
                    disabled={isBusy}
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-950/40 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <ReceiptText
                        size={17}
                        className="text-gray-500"
                      />

                      <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                        Supplier invoice
                      </p>
                    </div>

                    {selectedInvoice ? (
                      <div className="mt-2 flex items-center gap-2 text-xs text-green-700 dark:text-green-400">
                        <CheckCircle2 size={15} />
                        <span className="font-semibold">
                          {getInvoiceLabel(selectedInvoice)}
                        </span>
                        <span>selected</span>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {financials.supplierId
                          ? "No invoice selected. Find an existing invoice or create one."
                          : "Select a supplier to manage its invoices."}
                      </p>
                    )}

                    {invoiceLookupMessage && (
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {invoiceLookupMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleFindInvoice}
                      disabled={
                        !financials.supplierId ||
                        !financials.supplierInvoiceNumber.trim() ||
                        isBusy
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                      {isFindingInvoice ? (
                        <LoaderCircle
                          size={14}
                          className="animate-spin"
                        />
                      ) : (
                        <Search size={14} />
                      )}
                      Find invoice
                    </button>

                    <button
                      type="button"
                      onClick={handleCreateInvoice}
                      disabled={
                        !financials.supplierId ||
                        !financials.supplierInvoiceNumber.trim() ||
                        isBusy ||
                        Boolean(selectedInvoice)
                      }
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isCreatingInvoice ? (
                        <LoaderCircle
                          size={14}
                          className="animate-spin"
                        />
                      ) : (
                        <Plus size={14} />
                      )}
                      Create invoice
                    </button>
                  </div>
                </div>

                {supplierInvoices.length > 0 && (
                  <SelectField
                    label="Or select an existing open invoice"
                    value={selectedInvoiceId}
                    onChange={(invoiceId) => {
                      const invoice = supplierInvoices.find(
                        (item) => item.id === invoiceId
                      );

                      setSelectedInvoiceId(invoiceId);

                      if (invoice) {
                        const number = getInvoiceNumber(invoice);

                        if (number) {
                          updateFinancial(
                            "supplierInvoiceNumber",
                            number
                          );
                        }

                        setInvoiceLookupMessage(
                          "Existing open invoice selected."
                        );
                      }
                    }}
                    disabled={isBusy}
                    options={supplierInvoices.map((invoice) => ({
                      value: invoice.id,
                      label: getInvoiceLabel(invoice),
                    }))}
                    placeholder="Choose an open invoice"
                  />
                )}

                {financials.supplierId && !supplierInvoices.length && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    No open invoices for this supplier are currently in
                    the loaded invoice list. You can use Find invoice to
                    look up the reference or create a new invoice.
                  </p>
                )}

                {!selectedSupplier && financials.supplierId && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    The selected supplier could not be found in the
                    current supplier list. Please select it again.
                  </p>
                )}
              </div>

              {/* INVOICE ADJUSTMENTS */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Invoice adjustments
                  </h3>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Enter the invoice-level charges and discount.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Field
                    label="VAT amount (ETB)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={financials.vatAmount}
                    onChange={(value) =>
                      updateFinancial("vatAmount", value)
                    }
                  />

                  <Field
                    label="Transportation (ETB)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={financials.transportationCost}
                    onChange={(value) =>
                      updateFinancial("transportationCost", value)
                    }
                  />

                  <Field
                    label="Other charges (ETB)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={financials.otherCharges}
                    onChange={(value) =>
                      updateFinancial("otherCharges", value)
                    }
                  />

                  <Field
                    label="Discount (ETB)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={financials.discountAmount}
                    onChange={(value) =>
                      updateFinancial("discountAmount", value)
                    }
                  />
                </div>
              </div>

              {/* PRODUCT MAPPING */}
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                    Review and map imported products
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
                    Match each document row to an existing product.
                    Verify every quantity, batch number, expiry date,
                    purchase price, and selling price.
                  </p>
                </div>

                {visibleRows.length === 0 && (
                  <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                    No rows found in this sheet.
                  </div>
                )}

                {visibleRows.map((row) => {
                  const product = products.find(
                    (item) => item.id === row.productId
                  );

                  const purchaseUnits = getPurchasableUnits(product);
                  const sellableUnits = getSellableUnits(product);

                  return (
                    <div
                      key={row.id}
                      className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700"
                    >
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-gray-100 px-2 py-1 text-[10px] font-bold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                              SOURCE ROW {row.sourceRow}
                            </span>

                            {row.warnings.length > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                                <AlertCircle size={12} />
                                Review warnings
                              </span>
                            )}
                          </div>

                          <p className="mt-2 break-words text-sm font-semibold text-gray-900 dark:text-white">
                            {row.productName || "Unnamed imported product"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            {row.sku && `SKU: ${row.sku}`}
                            {row.barcode && ` · Barcode: ${row.barcode}`}
                            {row.unit && ` · Document unit: ${row.unit}`}
                          </p>
                        </div>
                      </div>

                      {row.warnings.length > 0 && (
                        <div className="mb-4 rounded-lg bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                          {row.warnings.map((warning, index) => (
                            <p key={index}>
                              {typeof warning === "string"
                                ? warning
                                : warning.message || JSON.stringify(warning)}
                            </p>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <SelectField
                          label="Existing product"
                          value={row.productId}
                          onChange={(productId) =>
                            updateRow(row.id, {
                              productId,
                              purchaseUnitId: "",
                              unitPrices: {},
                            })
                          }
                          required
                          options={products
                            .filter((item) => item.isActive !== false)
                            .map((item) => ({
                              value: item.id,
                              label: `${item.name}${item.sku ? ` (${item.sku})` : ""}`,
                            }))}
                          placeholder="Select product"
                        />

                        <SelectField
                          label="Purchase unit"
                          value={row.purchaseUnitId}
                          onChange={(purchaseUnitId) =>
                            updateRow(row.id, { purchaseUnitId })
                          }
                          required
                          options={purchaseUnits.map((unit) => ({
                            value: unit.id,
                            label: `${unit.name}${unit.abbreviation ? ` (${unit.abbreviation})` : ""}`,
                          }))}
                          placeholder={
                            product
                              ? "Select purchasable unit"
                              : "Select a product first"
                          }
                          disabled={!product}
                        />

                        <Field
                          label="Received quantity"
                          type="number"
                          min="0.001"
                          step="0.001"
                          value={row.quantity}
                          onChange={(quantity) =>
                            updateRow(row.id, { quantity })
                          }
                          required
                        />

                        <Field
                          label="Batch number"
                          value={row.batchNumber}
                          onChange={(batchNumber) =>
                            updateRow(row.id, { batchNumber })
                          }
                          required
                        />

                        <Field
                          label="Expiry date"
                          type="date"
                          value={row.expiryDate}
                          onChange={(expiryDate) =>
                            updateRow(row.id, { expiryDate })
                          }
                        />

                        <Field
                          label="Purchase price per purchase unit (ETB)"
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={row.purchasePrice}
                          onChange={(purchasePrice) =>
                            updateRow(row.id, { purchasePrice })
                          }
                          required
                        />
                      </div>

                      <div className="mt-4 rounded-xl bg-gray-50 p-3 dark:bg-gray-950/50">
                        <p className="mb-3 text-xs font-semibold text-gray-700 dark:text-gray-300">
                          Selling prices by product unit
                        </p>

                        {!product && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Select a product to configure selling prices.
                          </p>
                        )}

                        {product && sellableUnits.length === 0 && (
                          <p className="text-xs text-amber-700 dark:text-amber-400">
                            This product has no active sellable units.
                          </p>
                        )}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {sellableUnits.map((unit) => (
                            <Field
                              key={unit.id}
                              label={`Selling price · ${unit.name}`}
                              type="number"
                              min="0.01"
                              step="0.01"
                              value={row.unitPrices[unit.id] || ""}
                              onChange={(value) =>
                                updateUnitPrice(
                                  row.id,
                                  unit.id,
                                  value
                                )
                              }
                              required
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* SAVE */}
              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                  Saving creates a draft purchase request and records
                  delivery details. The selected supplier invoice is
                  passed to the parent receiving page. Stock is not
                  posted until the receipt is reviewed and posted.
                </p>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isBusy || rows.length === 0}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting || isSaving ? (
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                    />
                  ) : (
                    <CheckCircle2 size={17} />
                  )}

                  {isSubmitting || isSaving
                    ? "Saving receiving details..."
                    : retryReceiptId
                      ? "Retry saving same draft"
                      : "Create draft and save delivery"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
