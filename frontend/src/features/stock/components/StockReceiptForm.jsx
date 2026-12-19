"use client";
import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Select from "@/components/ui/Select";
import { useSupplierInvoices } from "@/features/supplier-invoices/hooks/useSupplierInvoices";
import {
  Plus,
  X,
  Loader2,
  FileText,
  Truck,
  CheckCircle2,
  UserPlus,
  FilePlus2,
  Package,
  ClipboardList,
  Receipt,
} from "lucide-react";

import StockReceiptItemForm from "./StockReceiptItemForm";
import { calculateReceiptTotals } from "../utils/stock-receipt.calculations";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const emptyItem = () => ({
  productId: "",
  requestedQuantity: "",
  receivedQuantity: "",
  purchaseUnitId: "",
  batchNumber: "",
  purchasePricePerPurchaseUnit: "",
  expiryDate: "",
  notes: "",
  unitPrices: [],
});

const emptyForm = () => ({
  supplierId: "",
  supplierInvoiceNumber: "",
  receivedAt: new Date().toISOString().slice(0, 10),
  vatAmount: "0",
  transportationCost: "0",
  otherCharges: "0",
  discountAmount: "0",
  items: [emptyItem()],
});

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300";

const currency = (value) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
  }).format(Number(value || 0));

const getEntity = (response, key) => {
  const payload = response?.data ?? response ?? {};
  const data = payload?.data ?? payload;

  return data?.[key] ?? payload?.[key] ?? data;
};

const getEntityId = (entity) =>
  entity?.id ??
  entity?.invoiceId ??
  entity?.supplierId ??
  entity?.supplier?.id ??
  entity?.invoice?.id ??
  entity?.invoice?.invoiceId ??
  entity?.data?.id ??
  entity?.data?.invoiceId ??
  entity?.data?.supplierId ??
  entity?.data?.supplier?.id ??
  entity?.data?.invoice?.id ??
  entity?.data?.invoice?.invoiceId ??
  null;

const getEntityInvoiceNumber = (entity) =>
  entity?.supplierInvoiceNumber ??
  entity?.invoice?.supplierInvoiceNumber ??
  entity?.data?.supplierInvoiceNumber ??
  entity?.data?.invoice?.supplierInvoiceNumber ??
  "";

const formatDateForInput = (value) => {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
};

const mapReceiptItem = (item) => ({
  productId: item.productId || "",

  requestedQuantity:
    item.requestedQuantity != null
      ? String(item.requestedQuantity)
      : "",

  receivedQuantity:
    item.receivedQuantity != null
      ? String(item.receivedQuantity)
      : "",

  purchaseUnitId: item.purchaseUnitId || "",

  batchNumber: item.batchNumber || "",

  purchasePricePerPurchaseUnit:
    item.purchasePricePerPurchaseUnit != null
      ? String(item.purchasePricePerPurchaseUnit)
      : "",

  expiryDate: formatDateForInput(item.expiryDate),

  notes: item.notes || "",

  unitPrices: (item.unitPrices || []).map((price) => ({
    productUnitId: price.productUnitId,
    sellingPrice: String(price.sellingPrice ?? ""),
  })),
});

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function StockReceiptForm({
  open,
  onOpenChange,
  receipt = null,
  mode: providedMode,
  suppliers = [],
  products = [],
  onSubmit,
  onCreateSupplier,
  onCreateInvoice,
  isSubmitting = false,
  isCreatingSupplier = false,
  isCreatingInvoice = false,
}) {
  const isEditing = Boolean(receipt?.id);

  const mode =
    providedMode || (isEditing ? "receiving" : "request");

  const isRequestMode = mode === "request";
  const isReceivingMode = mode === "receiving";

  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");

  const [supplierModalOpen, setSupplierModalOpen] =
    useState(false);

  const [invoiceModalOpen, setInvoiceModalOpen] =
    useState(false);

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    contactName: "",
    notes: "",
  });

  const [selectedInvoiceId, setSelectedInvoiceId] =
    useState("");

  const [createdInvoice, setCreatedInvoice] = useState(null);

  const [invoiceForm, setInvoiceForm] = useState({
    supplierInvoiceNumber: "",
  });

  // ------------------------------------------------
  // INITIALIZE FORM
  // ------------------------------------------------

  useEffect(() => {
    if (!open) return;

    if (receipt) {
      setForm({
        supplierId: receipt.supplierId || "",

        supplierInvoiceNumber:
          receipt.supplierInvoiceNumber || "",

        receivedAt: formatDateForInput(receipt.receivedAt),

        vatAmount: String(receipt.vatAmount ?? 0),

        transportationCost: String(
          receipt.transportationCost ?? 0
        ),

        otherCharges: String(receipt.otherCharges ?? 0),

        discountAmount: String(
          receipt.discountAmount ?? 0
        ),

        items:
          receipt.items?.map(mapReceiptItem) || [
            emptyItem(),
          ],
      });

      setSelectedInvoiceId(
        receipt.supplierInvoiceId || ""
      );

      setCreatedInvoice(null);
    } else {
      setForm(emptyForm());
      setSelectedInvoiceId("");
      setCreatedInvoice(null);
    }

    setSupplierModalOpen(false);
    setInvoiceModalOpen(false);

    setSupplierForm({
      name: "",
      phone: "",
      email: "",
      address: "",
      contactName: "",
      notes: "",
    });

    setInvoiceForm({
      supplierInvoiceNumber: "",
    });

    setFormError("");
  }, [open, receipt]);

  // ------------------------------------------------
  // SUPPLIER OPTIONS
  // ------------------------------------------------

  const activeSuppliers = useMemo(
    () =>
      suppliers.filter(
        (supplier) => supplier.isActive !== false
      ),
    [suppliers]
  );

  const supplierOptions = useMemo(
    () =>
      activeSuppliers.map((supplier) => ({
        value: supplier.id,
        label: supplier.name,
      })),
    [activeSuppliers]
  );

  const selectedSupplier = useMemo(
    () =>
      suppliers.find(
        (supplier) => supplier.id === form.supplierId
      ) || null,
    [suppliers, form.supplierId]
  );

  // ------------------------------------------------
  // SUPPLIER-SPECIFIC INVOICE QUERY
  // ------------------------------------------------

  const invoicesQuery = useSupplierInvoices(
    {
      supplierId: form.supplierId,
      limit: 100,
    },
    {
      enabled: Boolean(
        open &&
        isReceivingMode &&
        form.supplierId
      ),
    }
  );

  const supplierInvoices =
    invoicesQuery.data?.invoices ?? [];

  // ------------------------------------------------
  // INVOICE OPTIONS
  // ------------------------------------------------

  const availableInvoices = useMemo(() => {
    const filteredInvoices = supplierInvoices.filter(
      (invoice) => {
        const status = String(
          invoice.status || ""
        ).toUpperCase();

        return (
          invoice.supplierId === form.supplierId &&
          ["OPEN", "PARTIALLY_PAID"].includes(status) &&
          !invoice.isVoided
        );
      }
    );

    // Keep a newly created invoice selectable immediately.
    if (
      createdInvoice &&
      createdInvoice.supplierId === form.supplierId &&
      ["OPEN", "PARTIALLY_PAID"].includes(
        String(createdInvoice.status || "OPEN").toUpperCase()
      ) &&
      !createdInvoice.isVoided &&
      !filteredInvoices.some(
        (invoice) => invoice.id === createdInvoice.id
      )
    ) {
      return [...filteredInvoices, createdInvoice];
    }

    return filteredInvoices;
  }, [
    supplierInvoices,
    form.supplierId,
    createdInvoice,
  ]);

  const invoiceOptions = useMemo(
    () =>
      availableInvoices.map((invoice) => ({
        value: invoice.id,
        label: invoice.supplierInvoiceNumber
          ? `${invoice.supplierInvoiceNumber} · ${invoice.invoiceNumber || ""}`
          : invoice.invoiceNumber,
      })),
    [availableInvoices]
  );

  const selectedInvoice = useMemo(() => {
    if (createdInvoice?.id === selectedInvoiceId) {
      return createdInvoice;
    }

    return (
      availableInvoices.find(
        (invoice) => invoice.id === selectedInvoiceId
      ) || null
    );
  }, [
    availableInvoices,
    selectedInvoiceId,
    createdInvoice,
  ]);

  // ------------------------------------------------
  // TOTALS
  // ------------------------------------------------

  const totals = calculateReceiptTotals(form);

  // ------------------------------------------------
  // GENERAL FORM HELPERS
  // ------------------------------------------------

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const updateItem = (index, updatedItem) => {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? updatedItem : item
      ),
    }));
  };

  const addItem = () => {
    setForm((current) => ({
      ...current,
      items: [...current.items, emptyItem()],
    }));
  };

  const removeItem = (index) => {
    setForm((current) => ({
      ...current,
      items: current.items.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  };

  // ------------------------------------------------
  // SUPPLIER SELECTION
  // ------------------------------------------------

  const handleSupplierChange = (option) => {
    const supplierId = option?.value || "";

    updateField("supplierId", supplierId);

    setSelectedInvoiceId("");
    setCreatedInvoice(null);

    updateField("supplierInvoiceNumber", "");

    setFormError("");
  };

  // ------------------------------------------------
  // SUPPLIER MODAL
  // ------------------------------------------------

  const updateSupplierField = (field, value) => {
    setSupplierForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const openSupplierModal = () => {
    setFormError("");

    setSupplierForm({
      name: "",
      phone: "",
      email: "",
      address: "",
      contactName: "",
      notes: "",
    });

    setSupplierModalOpen(true);
  };

  const handleCreateSupplier = async (event) => {
    event.preventDefault();

    setFormError("");

    if (!supplierForm.name.trim()) {
      setFormError("Enter the supplier name.");
      return;
    }

    try {
      const payload = {
        name: supplierForm.name.trim(),
        phone: supplierForm.phone.trim() || null,
        email: supplierForm.email.trim() || null,
        address: supplierForm.address.trim() || null,
        contactName:
          supplierForm.contactName.trim() || null,
        notes: supplierForm.notes.trim() || null,
      };

      if (!onCreateSupplier) {
        throw new Error(
          "Supplier creation is not available."
        );
      }

      const result = await onCreateSupplier(payload);

      const created = getEntity(result, "supplier");
      const supplierId = getEntityId(created);

      if (!supplierId) {
        throw new Error(
          "Supplier was created, but its ID was not returned. Refresh the supplier list and select it."
        );
      }

      updateField("supplierId", supplierId);

      setSelectedInvoiceId("");
      setCreatedInvoice(null);

      updateField("supplierInvoiceNumber", "");

      setSupplierModalOpen(false);

      setSupplierForm({
        name: "",
        phone: "",
        email: "",
        address: "",
        contactName: "",
        notes: "",
      });

      setFormError("");
    } catch (error) {
      setFormError(
        error?.message || "Unable to create supplier."
      );
    }
  };

  // ------------------------------------------------
  // INVOICE SELECTION
  // ------------------------------------------------

  const handleInvoiceChange = (option) => {
    const invoiceId = option?.value || "";

    setSelectedInvoiceId(invoiceId);
    setCreatedInvoice(null);

    const invoice = availableInvoices.find(
      (item) => item.id === invoiceId
    );

    updateField(
      "supplierInvoiceNumber",
      invoice?.supplierInvoiceNumber || ""
    );

    setFormError("");
  };

  // ------------------------------------------------
  // INVOICE MODAL
  // ------------------------------------------------

  const updateInvoiceField = (field, value) => {
    setInvoiceForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const openInvoiceModal = () => {
    if (!form.supplierId) {
      setFormError(
        "Select a supplier before creating an invoice."
      );
      return;
    }

    setFormError("");

    setInvoiceForm({
      supplierInvoiceNumber: "",
    });

    setInvoiceModalOpen(true);
  };

  const handleCreateInvoice = async (event) => {
    event.preventDefault();

    setFormError("");

    if (!form.supplierId) {
      setFormError(
        "Select a supplier before creating an invoice."
      );
      return;
    }

    const supplierInvoiceNumber =
      invoiceForm.supplierInvoiceNumber.trim();

    if (!supplierInvoiceNumber) {
      setFormError(
        "Enter the supplier invoice number printed on the invoice."
      );
      return;
    }

    try {
      const payload = {
        supplierId: form.supplierId,
        supplierInvoiceNumber,
      };

      if (!onCreateInvoice) {
        throw new Error(
          "Invoice creation is not available."
        );
      }

      const result = await onCreateInvoice(payload);

      const created = getEntity(result, "invoice");
      const invoiceId = getEntityId(created);

      if (!invoiceId) {
        throw new Error(
          "The invoice response did not contain an invoice ID. Refresh the invoice list and check whether the invoice was created."
        );
      }

      const normalizedInvoice = {
        ...created,
        id: invoiceId,
        supplierId: form.supplierId,
        supplierInvoiceNumber:
          getEntityInvoiceNumber(created) ||
          supplierInvoiceNumber,
        status: created?.status || "OPEN",
      };

      setCreatedInvoice(normalizedInvoice);
      setSelectedInvoiceId(invoiceId);

      updateField(
        "supplierInvoiceNumber",
        normalizedInvoice.supplierInvoiceNumber
      );

      setInvoiceModalOpen(false);

      setInvoiceForm({
        supplierInvoiceNumber: "",
      });

      setFormError("");
    } catch (error) {
      setFormError(
        error?.message || "Unable to create supplier invoice."
      );
    }
  };

  // ------------------------------------------------
  // REQUEST VALIDATION
  // ------------------------------------------------

  const validateRequest = () => {
    if (!form.supplierId) {
      return "Please select a supplier.";
    }

    if (!form.items.length) {
      return "Add at least one product to the purchase request.";
    }

    for (
      let index = 0;
      index < form.items.length;
      index += 1
    ) {
      const item = form.items[index];

      if (
        !item.productId ||
        !item.purchaseUnitId ||
        !item.requestedQuantity
      ) {
        return `Complete the product, purchase unit and requested quantity in product line ${index + 1}.`;
      }

      if (Number(item.requestedQuantity) <= 0) {
        return `Requested quantity in product line ${index + 1} must be greater than zero.`;
      }
    }

    return null;
  };

  // ------------------------------------------------
  // RECEIVING VALIDATION
  // ------------------------------------------------

  const validateReceiving = () => {
    if (!form.supplierId) {
      return "Please select a supplier.";
    }

    if (!selectedInvoiceId) {
      return "Select an existing supplier invoice or create a new invoice before saving delivery details.";
    }

    if (!form.receivedAt) {
      return "Please select the receipt date.";
    }

    if (!form.items.length) {
      return "There are no products in this receipt.";
    }

    for (
      let index = 0;
      index < form.items.length;
      index += 1
    ) {
      const item = form.items[index];

      if (
        !item.productId ||
        !item.purchaseUnitId ||
        !item.requestedQuantity ||
        !item.receivedQuantity ||
        !item.batchNumber.trim() ||
        !item.purchasePricePerPurchaseUnit
      ) {
        return `Complete the required receiving fields in product line ${index + 1}.`;
      }

      if (Number(item.requestedQuantity) <= 0) {
        return `Requested quantity in product line ${index + 1} must be greater than zero.`;
      }

      if (Number(item.receivedQuantity) <= 0) {
        return `Received quantity in product line ${index + 1} must be greater than zero.`;
      }

      if (
        Number(item.purchasePricePerPurchaseUnit) <= 0
      ) {
        return `Purchase price in product line ${index + 1} must be greater than zero.`;
      }

      if (!item.unitPrices?.length) {
        return `Add selling prices in product line ${index + 1}.`;
      }

      if (
        item.unitPrices.some(
          (price) =>
            price.sellingPrice === "" ||
            Number(price.sellingPrice) < 0
        )
      ) {
        return `Complete all selling prices in product line ${index + 1}.`;
      }
    }

    return null;
  };

  // ------------------------------------------------
  // SUBMIT
  // ------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    setFormError("");

    const validationError = isRequestMode
      ? validateRequest()
      : validateReceiving();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    let payload;

    if (isRequestMode) {
      payload = {
        supplierId: form.supplierId,

        items: form.items.map((item) => ({
          productId: item.productId,

          requestedQuantity: Number(
            item.requestedQuantity
          ),

          purchaseUnitId: item.purchaseUnitId,

          notes: item.notes.trim() || null,
        })),
      };
    } else {
      payload = {
        supplierId: form.supplierId,

        supplierInvoiceNumber:
          selectedInvoice?.supplierInvoiceNumber ||
          form.supplierInvoiceNumber.trim() ||
          null,

        receivedAt: form.receivedAt,

        vatAmount: Number(form.vatAmount || 0),

        transportationCost: Number(
          form.transportationCost || 0
        ),

        otherCharges: Number(form.otherCharges || 0),

        discountAmount: Number(
          form.discountAmount || 0
        ),

        items: form.items.map((item) => ({
          productId: item.productId,

          requestedQuantity: Number(
            item.requestedQuantity
          ),

          receivedQuantity: Number(
            item.receivedQuantity
          ),

          purchaseUnitId: item.purchaseUnitId,

          batchNumber: item.batchNumber.trim(),

          purchasePricePerPurchaseUnit: Number(
            item.purchasePricePerPurchaseUnit
          ),

          expiryDate: item.expiryDate || null,

          notes: item.notes.trim() || null,

          unitPrices: item.unitPrices.map((price) => ({
            productUnitId: price.productUnitId,
            sellingPrice: Number(price.sellingPrice),
          })),
        })),
      };
    }

    try {
      await onSubmit?.(payload, {
        mode,
        supplierInvoiceId: isReceivingMode
          ? selectedInvoiceId
          : null,
      });

      onOpenChange(false);
    } catch (error) {
      setFormError(
        error?.message || "Unable to save this receipt."
      );
    }
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <>
      <Dialog.Root open={open} onOpenChange={onOpenChange}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-[101] flex max-h-[94vh] w-[calc(100%-1rem)] max-w-6xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 shadow-2xl dark:border-gray-800 dark:bg-gray-950 sm:w-[calc(100%-2rem)]">
            {/* HEADER */}

            <div className="flex items-center justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-900 sm:px-6">
              <div>
                <Dialog.Title className="flex items-center gap-2 text-lg font-bold text-gray-900 dark:text-white">
                  {isRequestMode ? (
                    <ClipboardList
                      size={20}
                      className="text-green-700"
                    />
                  ) : (
                    <Package
                      size={20}
                      className="text-green-700"
                    />
                  )}

                  {isRequestMode
                    ? isEditing
                      ? "Edit purchase request"
                      : "New purchase request"
                    : "Record supplier delivery"}
                </Dialog.Title>

                <Dialog.Description className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {isRequestMode
                    ? "Prepare the products and quantities you want to order from your supplier."
                    : "Record the actual delivered products and verify them against the original request."}
                </Dialog.Description>
              </div>

              <Dialog.Close
                disabled={isSubmitting}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={19} />
              </Dialog.Close>
            </div>

            <form
              onSubmit={handleSubmit}
              className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6"
            >
              {/* SUPPLIER SECTION */}

              <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
                      <Truck size={19} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                        Supplier information
                      </h3>

                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {isRequestMode
                          ? "Choose the supplier you want to send this request to."
                          : "Confirm the supplier who delivered these products."}
                      </p>
                    </div>
                  </div>

                  {!isEditing && (
                    <button
                      type="button"
                      onClick={openSupplierModal}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-800 transition hover:bg-green-100 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
                    >
                      <UserPlus size={15} />
                      Add supplier
                    </button>
                  )}
                </div>

                <div>
                  <label className={labelClass}>
                    Select supplier *
                  </label>

                  <Select
                    options={supplierOptions}
                    value={
                      supplierOptions.find(
                        (option) =>
                          option.value === form.supplierId
                      ) || null
                    }
                    onChange={handleSupplierChange}
                    placeholder="Search or select supplier..."
                    isClearable
                  />
                </div>

                {selectedSupplier && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2.5 dark:bg-green-950/30">
                    <CheckCircle2
                      size={16}
                      className="shrink-0 text-green-700 dark:text-green-400"
                    />

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-green-800 dark:text-green-300">
                        {selectedSupplier.name}
                      </p>

                      <p className="text-[11px] text-green-700/80 dark:text-green-400/80">
                        Supplier selected successfully
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* REQUEST MODE INFORMATION */}

              {isRequestMode && (
                <section className="flex gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
                  <FileText
                    size={19}
                    className="mt-0.5 shrink-0 text-blue-700 dark:text-blue-400"
                  />

                  <div>
                    <h3 className="text-sm font-bold text-blue-900 dark:text-blue-200">
                      Purchase request
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-blue-800 dark:text-blue-300">
                      This request contains product names, requested
                      quantities, purchase units and notes only.
                      No prices or financial details will be included.
                      You can download the request and send it to
                      your supplier.
                    </p>
                  </div>
                </section>
              )}

              {/* RECEIVING MODE INVOICE */}

              {isReceivingMode && (
                <>
                  <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                        <FileText size={19} />
                      </div>

                      <div>
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                          Supplier invoice
                        </h3>

                        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                          Select an unpaid or partially paid supplier
                          invoice, or create a new one.
                        </p>
                      </div>
                    </div>

                    {!form.supplierId ? (
                      <div className="rounded-xl border border-dashed border-gray-300 px-4 py-5 text-center dark:border-gray-700">
                        <FileText
                          size={22}
                          className="mx-auto text-gray-400"
                        />

                        <p className="mt-2 text-xs font-medium text-gray-600 dark:text-gray-300">
                          Select a supplier first
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                          <div className="min-w-0 flex-1">
                            <label className={labelClass}>
                              Select open or partially paid invoice *
                            </label>

                            <Select
                              options={invoiceOptions}
                              value={
                                invoiceOptions.find(
                                  (option) =>
                                    option.value === selectedInvoiceId
                                ) || null
                              }
                              onChange={handleInvoiceChange}
                              placeholder={
                                invoicesQuery.isFetching
                                  ? "Loading supplier invoices..."
                                  : "Choose an existing invoice..."
                              }
                              isClearable
                              isLoading={invoicesQuery.isFetching}
                            />

                            {invoicesQuery.isError && (
                              <p className="mt-2 text-xs text-red-600 dark:text-red-400">
                                Unable to load this supplier's invoices.
                                Please try again by changing the supplier
                                or reopening the form.
                              </p>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={openInvoiceModal}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
                          >
                            <FilePlus2 size={16} />
                            New invoice
                          </button>
                        </div>

                        {!invoicesQuery.isFetching &&
                          !invoicesQuery.isError &&
                          availableInvoices.length === 0 &&
                          !selectedInvoiceId && (
                            <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                              No open or partially paid invoices found
                              for this supplier. Create an invoice to
                              continue.
                            </p>
                          )}

                        {selectedInvoiceId && (
                          <div className="mt-4 rounded-xl border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30">
                            <div className="flex items-start gap-2">
                              <CheckCircle2
                                size={17}
                                className="mt-0.5 shrink-0 text-green-700 dark:text-green-400"
                              />

                              <div className="min-w-0">
                                <p className="text-xs font-bold text-green-800 dark:text-green-300">
                                  Invoice selected successfully
                                </p>

                                <p className="mt-1 break-all text-xs text-green-800 dark:text-green-300">
                                  {selectedInvoice?.supplierInvoiceNumber ||
                                    selectedInvoice?.invoiceNumber ||
                                    form.supplierInvoiceNumber ||
                                    "New supplier invoice"}
                                </p>

                                <p className="mt-1 text-[11px] text-green-700/80 dark:text-green-400/80">
                                  This delivery will be attached to this
                                  invoice when it is posted.
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </section>

                  {/* RECEIPT DATE */}

                  <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400">
                        <Receipt size={19} />
                      </div>

                      <div className="flex-1">
                        <label className={labelClass}>
                          Actual delivery date *
                        </label>

                        <input
                          type="date"
                          className={inputClass}
                          value={form.receivedAt}
                          onChange={(event) =>
                            updateField(
                              "receivedAt",
                              event.target.value
                            )
                          }
                        />
                      </div>
                    </div>
                  </section>
                </>
              )}

              {/* PRODUCTS */}

              <section>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400">
                      <Package size={19} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                        {isRequestMode
                          ? "Requested products"
                          : "Delivered products"}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {isRequestMode
                          ? "Specify the products and quantities you want to order."
                          : "Compare actual delivered quantities against your original request."}
                      </p>
                    </div>
                  </div>

                  {isRequestMode && (
                    <button
                      type="button"
                      onClick={addItem}
                      className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-800 hover:bg-green-100 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
                    >
                      <Plus size={15} />
                      Add product
                    </button>
                  )}
                </div>

                <div className="space-y-4">
                  {form.items.map((item, index) => (
                    <StockReceiptItemForm
                      key={index}
                      index={index}
                      item={item}
                      products={products}
                      mode={mode}
                      onChange={(updated) =>
                        updateItem(index, updated)
                      }
                      onRemove={() => removeItem(index)}
                      canRemove={isRequestMode}
                    />
                  ))}
                </div>
              </section>

              {/* RECEIVING FINANCIAL DETAILS */}

              {isReceivingMode && (
                <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
                  <div className="mb-4">
                    <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                      Delivery financial details
                    </h3>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Enter the financial charges for this delivery.
                      When this receipt is posted, its amounts are
                      added to the selected supplier invoice along
                      with other receipts attached to it.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {[
                      ["vatAmount", "VAT amount"],
                      ["transportationCost", "Transportation"],
                      ["otherCharges", "Other charges"],
                      ["discountAmount", "Discount"],
                    ].map(([field, label]) => (
                      <div key={field}>
                        <label className={labelClass}>
                          {label} (ETB)
                        </label>

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          className={inputClass}
                          value={form[field]}
                          onChange={(event) =>
                            updateField(field, event.target.value)
                          }
                        />
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 space-y-3 border-t border-gray-100 pt-4 text-sm dark:border-gray-800">
                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Product purchase total</span>

                      <span className="font-medium">
                        {currency(totals.productPurchaseTotal)}
                      </span>
                    </div>

                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>VAT</span>
                      <span>{currency(totals.vatAmount)}</span>
                    </div>

                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Transportation and other charges</span>

                      <span>
                        {currency(
                          totals.transportationCost +
                            totals.otherCharges
                        )}
                      </span>
                    </div>

                    <div className="flex justify-between text-gray-600 dark:text-gray-400">
                      <span>Discount</span>

                      <span>
                        -{currency(totals.discountAmount)}
                      </span>
                    </div>

                    <div className="flex justify-between border-t border-gray-200 pt-3 text-base font-bold text-gray-900 dark:border-gray-700 dark:text-white">
                      <span>Estimated invoice total</span>

                      <span>
                        {currency(totals.invoiceTotal)}
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-400">
                      VAT, transportation, other charges and
                      discounts do not change product purchase
                      cost or product profit.
                    </p>
                  </div>
                </section>
              )}

              {/* ERRORS */}

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                  {formError}
                </div>
              )}

              {/* FOOTER */}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:items-center sm:justify-between dark:border-gray-800">
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {isRequestMode
                    ? "Saving creates a purchase request. No inventory changes occur."
                    : "Saving records delivery details. Inventory changes only when you post the receipt."}
                </p>

                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onOpenChange(false)}
                    className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />
                    ) : (
                      <Plus size={16} />
                    )}

                    {isSubmitting
                      ? "Saving..."
                      : isRequestMode
                        ? isEditing
                          ? "Save request changes"
                          : "Create purchase request"
                        : "Save delivery details"}
                  </button>
                </div>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* QUICK SUPPLIER CREATION MODAL */}

      <Dialog.Root
        open={supplierModalOpen}
        onOpenChange={setSupplierModalOpen}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-[111] max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
                  <UserPlus size={19} />
                </div>

                <div>
                  <Dialog.Title className="text-base font-bold text-gray-900 dark:text-white">
                    Add new supplier
                  </Dialog.Title>

                  <Dialog.Description className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Create a supplier and automatically select it.
                  </Dialog.Description>
                </div>
              </div>

              <Dialog.Close
                disabled={isCreatingSupplier}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                aria-label="Close supplier dialog"
              >
                <X size={18} />
              </Dialog.Close>
            </div>

            <form
              onSubmit={handleCreateSupplier}
              className="mt-5 space-y-4"
            >
              <div>
                <label className={labelClass}>
                  Supplier name *
                </label>

                <input
                  autoFocus
                  required
                  className={inputClass}
                  value={supplierForm.name}
                  onChange={(event) =>
                    updateSupplierField(
                      "name",
                      event.target.value
                    )
                  }
                  placeholder="Enter supplier name"
                  maxLength={150}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Phone number
                  </label>

                  <input
                    className={inputClass}
                    value={supplierForm.phone}
                    onChange={(event) =>
                      updateSupplierField(
                        "phone",
                        event.target.value
                      )
                    }
                    placeholder="Phone number"
                    maxLength={30}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Email
                  </label>

                  <input
                    type="email"
                    className={inputClass}
                    value={supplierForm.email}
                    onChange={(event) =>
                      updateSupplierField(
                        "email",
                        event.target.value
                      )
                    }
                    placeholder="Email address"
                    maxLength={150}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Contact person
                  </label>

                  <input
                    className={inputClass}
                    value={supplierForm.contactName}
                    onChange={(event) =>
                      updateSupplierField(
                        "contactName",
                        event.target.value
                      )
                    }
                    placeholder="Contact name"
                    maxLength={100}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Address
                  </label>

                  <input
                    className={inputClass}
                    value={supplierForm.address}
                    onChange={(event) =>
                      updateSupplierField(
                        "address",
                        event.target.value
                      )
                    }
                    placeholder="Supplier address"
                    maxLength={250}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>
                  Notes
                </label>

                <textarea
                  className={inputClass}
                  rows={3}
                  value={supplierForm.notes}
                  onChange={(event) =>
                    updateSupplierField(
                      "notes",
                      event.target.value
                    )
                  }
                  placeholder="Optional notes"
                  maxLength={500}
                />
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end dark:border-gray-800">
                <button
                  type="button"
                  disabled={isCreatingSupplier}
                  onClick={() => setSupplierModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isCreatingSupplier ||
                    !supplierForm.name.trim()
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingSupplier ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Plus size={16} />
                  )}

                  {isCreatingSupplier
                    ? "Creating supplier..."
                    : "Create supplier"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {/* QUICK INVOICE CREATION MODAL */}

      <Dialog.Root
        open={invoiceModalOpen}
        onOpenChange={setInvoiceModalOpen}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-sm" />

          <Dialog.Content className="fixed left-1/2 top-1/2 z-[111] max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-gray-800 dark:bg-gray-900 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
                  <FilePlus2 size={19} />
                </div>

                <div>
                  <Dialog.Title className="text-base font-bold text-gray-900 dark:text-white">
                    Create supplier invoice
                  </Dialog.Title>

                  <Dialog.Description className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Enter the invoice reference printed on the supplier's
                    invoice. The invoice will be selected automatically.
                  </Dialog.Description>
                </div>
              </div>

              <Dialog.Close
                disabled={isCreatingInvoice}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                aria-label="Close invoice dialog"
              >
                <X size={18} />
              </Dialog.Close>
            </div>

            <div className="mt-4 rounded-xl bg-blue-50 px-3 py-2.5 dark:bg-blue-950/30">
              <p className="text-xs text-blue-800 dark:text-blue-300">
                Supplier
              </p>

              <p className="mt-1 text-sm font-semibold text-blue-900 dark:text-blue-200">
                {selectedSupplier?.name || "Selected supplier"}
              </p>
            </div>

            <form
              onSubmit={handleCreateInvoice}
              className="mt-5 space-y-4"
            >
              <div>
                <label className={labelClass}>
                  Supplier invoice number *
                </label>

                <input
                  autoFocus
                  required
                  className={inputClass}
                  value={invoiceForm.supplierInvoiceNumber}
                  onChange={(event) =>
                    updateInvoiceField(
                      "supplierInvoiceNumber",
                      event.target.value
                    )
                  }
                  placeholder="Enter supplier invoice reference"
                  maxLength={100}
                />

                <p className="mt-1 text-[11px] text-gray-400">
                  Enter the reference printed on the supplier's invoice.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
                >
                  {formError}
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={isCreatingInvoice}
                  onClick={() => setInvoiceModalOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={
                    isCreatingInvoice ||
                    !invoiceForm.supplierInvoiceNumber.trim()
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isCreatingInvoice ? (
                    <Loader2
                      size={16}
                      className="animate-spin"
                    />
                  ) : (
                    <Plus size={16} />
                  )}

                  {isCreatingInvoice
                    ? "Creating invoice..."
                    : "Create and select invoice"}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
