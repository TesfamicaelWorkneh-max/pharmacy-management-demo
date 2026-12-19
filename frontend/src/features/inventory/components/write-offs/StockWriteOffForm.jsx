
"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  TrendingDown,
} from "lucide-react";

import Select from "@/components/ui/Select";

import {
  useInventory,
  useInventoryBatches,
  useCreateStockWriteOff,
  useUpdateStockWriteOff,
} from "../../hooks/useInventory";

import {
  formatQuantity,
  formatCurrency,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

// ==================================================
// HELPERS
// ==================================================

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-rose-500 focus:ring-2 focus:ring-rose-500/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300";

const getProducts = (response) =>
  response?.data?.inventory ??
  response?.data?.products ??
  response?.inventory ??
  response?.products ??
  [];

const getBatches = (response) =>
  response?.data?.batches ??
  response?.batches ??
  [];

const getProductUnits = (product) =>
  product?.units ??
  product?.productUnits ??
  product?.productUnit ??
  [];

const getBaseUnitLabel = (product) => {
  const baseUnit = getProductUnits(product).find(
    (unit) => unit.isBaseUnit || unit.isBase
  );

  return (
    baseUnit?.name ||
    baseUnit?.unitName ||
    baseUnit?.unit?.name ||
    "Base units"
  );
};

const createEmptyItem = () => ({
  productId: "",
  productBatchId: "",
  writeOffQuantity: "",
  notes: "",
});

const mapWriteOffItems = (items = []) =>
  items.map((item) => ({
    productId:
      item.productId ||
      item.product?.id ||
      "",
    productBatchId:
      item.productBatchId ||
      item.productBatch?.id ||
      item.batch?.id ||
      "",
    writeOffQuantity: item.writeOffQuantity ?? "",
    notes: item.notes || "",
  }));

const getBatchStatusStyle = (status) => {
  const styles = {
    ACTIVE:
      "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400",
    QUARANTINED:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
    RECALLED:
      "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
    EXPIRED:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  };

  return styles[status] || styles.ACTIVE;
};

const isValidQuantity = (value) => {
  if (value === "" || value === null || value === undefined) {
    return false;
  }

  const normalized = String(value).trim();

  if (!/^\d{1,11}(\.\d{1,3})?$/.test(normalized)) {
    return false;
  }

  const quantity = Number(normalized);

  return Number.isFinite(quantity) && quantity > 0;
};

// ==================================================
// WRITE-OFF ITEM FORM
// ==================================================

function StockWriteOffItemForm({
  index,
  item,
  products,
  onChange,
  onRemove,
  canRemove,
  disabled,
}) {
  const selectedProduct =
    products.find(
      (product) => product.id === item.productId
    ) || null;

  const {
    data: batchResponse,
    isLoading: batchesLoading,
    isFetching: batchesFetching,
    isError: batchesError,
    refetch: refetchBatches,
  } = useInventoryBatches(item.productId);

  const batches = getBatches(batchResponse);

  const selectedBatch =
    batches.find(
      (batch) => batch.id === item.productBatchId
    ) || null;

  const productOptions = products.map((product) => ({
    value: product.id,
    label: `${product.name}${
      product.sku ? ` (${product.sku})` : ""
    }`,
  }));

  const batchOptions = batches.map((batch) => {
    const warnings = [];

    if (batch.isExpired || batch.status === "EXPIRED") {
      warnings.push("Expired");
    } else if (batch.isExpiringSoon) {
      warnings.push("Expiring soon");
    }

    if (batch.status !== "ACTIVE") {
      warnings.push(batch.status);
    }

    return {
      value: batch.id,
      label: [
        batch.batchNumber || "Unnamed batch",
        `Stock: ${formatQuantity(batch.remainingQuantity)}`,
        batch.status,
        ...warnings.filter(
          (warning) => warning !== batch.status
        ),
      ].join(" • "),
    };
  });

  const systemQuantity = Number(
    selectedBatch?.remainingQuantity || 0
  );

  const writeOffQuantity = Number(
    item.writeOffQuantity || 0
  );

  const remainingAfter =
    systemQuantity - writeOffQuantity;

  const hasQuantity =
    item.writeOffQuantity !== "" &&
    item.writeOffQuantity !== null &&
    item.writeOffQuantity !== undefined;

  const exceedsAvailable =
    Boolean(selectedBatch) &&
    hasQuantity &&
    writeOffQuantity > systemQuantity;

  const estimatedCost =
    writeOffQuantity *
    Number(selectedBatch?.purchasePrice || 0);

  // ------------------------------------------------
  // UPDATE HELPERS
  // ------------------------------------------------

  const update = (field, value) => {
    onChange({
      ...item,
      [field]: value,
    });
  };

  const selectProduct = (option) => {
    onChange({
      ...item,
      productId: option?.value || "",
      productBatchId: "",
      writeOffQuantity: "",
    });
  };

  const selectBatch = (option) => {
    onChange({
      ...item,
      productBatchId: option?.value || "",
      writeOffQuantity: "",
    });
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      {/* HEADER */}

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
            <Package size={17} />
          </div>

          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
              Write-off item {index + 1}
            </h4>

            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Select the affected batch and enter the quantity to remove.
            </p>
          </div>
        </div>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-red-950/30"
          >
            <Trash2 size={15} />
            Remove
          </button>
        )}
      </div>

      {/* PRODUCT AND BATCH */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Product *
          </label>

          <Select
            options={productOptions}
            value={
              productOptions.find(
                (option) => option.value === item.productId
              ) || null
            }
            onChange={selectProduct}
            placeholder="Search or select a product..."
            isClearable
            isDisabled={disabled}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className={labelClass + " mb-0"}>
              Product batch *
            </label>

            {item.productId && batchesError && (
              <button
                type="button"
                onClick={() => refetchBatches()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-600 hover:underline dark:text-rose-400"
              >
                <RefreshCw size={12} />
                Retry
              </button>
            )}
          </div>

          <Select
            options={batchOptions}
            value={
              batchOptions.find(
                (option) => option.value === item.productBatchId
              ) || null
            }
            onChange={selectBatch}
            placeholder={
              !item.productId
                ? "Select a product first"
                : batchesLoading
                  ? "Loading batches..."
                  : batches.length === 0
                    ? "No batches available"
                    : "Select a batch..."
            }
            isClearable
            isDisabled={
              disabled ||
              !item.productId ||
              batchesLoading ||
              batches.length === 0
            }
          />

          {batchesFetching && !batchesLoading && (
            <p className="mt-1 text-[11px] text-gray-400">
              Refreshing batch information...
            </p>
          )}

          {batchesError && (
            <p className="mt-1 text-[11px] text-red-600 dark:text-red-400">
              Could not load batches. Please retry.
            </p>
          )}
        </div>
      </div>

      {/* SELECTED BATCH INFORMATION */}

      {selectedBatch && (
        <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-950">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Selected batch
              </p>

              <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                {selectedBatch.batchNumber}
              </p>
            </div>

            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${getBatchStatusStyle(
                selectedBatch.status
              )}`}
            >
              {selectedBatch.status}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Current quantity
              </p>

              <p className="mt-1 text-sm font-bold text-gray-900 dark:text-white">
                {formatQuantity(systemQuantity)}
              </p>
            </div>

            <div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Batch condition
              </p>

              <p className="mt-1 text-xs font-semibold text-gray-700 dark:text-gray-300">
                {selectedBatch.isExpired
                  ? "Expired"
                  : selectedBatch.isSellable
                    ? "Sellable"
                    : "Not sellable"}
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Expiry date
              </p>

              <p className="mt-1 text-xs font-semibold text-gray-700 dark:text-gray-300">
                {selectedBatch.expiryDate
                  ? new Date(
                      selectedBatch.expiryDate
                    ).toLocaleDateString("en-GB")
                  : "Not applicable"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* QUANTITY AND PREVIEW */}

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Quantity to write off *
          </label>

          <input
            type="number"
            min="0.001"
            step="0.001"
            max={
              selectedBatch
                ? systemQuantity
                : undefined
            }
            className={inputClass}
            value={item.writeOffQuantity ?? ""}
            onChange={(event) =>
              update("writeOffQuantity", event.target.value)
            }
            placeholder="Enter quantity to remove"
            disabled={disabled || !selectedBatch}
          />

          <p className="mt-1 text-[11px] text-gray-400">
            Enter quantity in {getBaseUnitLabel(selectedProduct)}.
            Maximum three decimal places.
          </p>
        </div>

        <div>
          <label className={labelClass}>
            Remaining quantity after write-off
          </label>

          <div className="flex min-h-[42px] items-center rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-gray-700 dark:bg-gray-950">
            {!selectedBatch || !hasQuantity ? (
              <span className="text-sm text-gray-400">
                Enter the quantity to see the remaining stock.
              </span>
            ) : exceedsAvailable ? (
              <span className="text-sm font-semibold text-red-600 dark:text-red-400">
                Quantity exceeds available stock.
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-sm font-bold text-rose-600 dark:text-rose-400">
                <TrendingDown size={16} />
                {formatQuantity(remainingAfter)}
              </span>
            )}
          </div>
        </div>

        {selectedBatch && hasQuantity && !exceedsAvailable && (
          <div className="md:col-span-2 rounded-xl border border-rose-100 bg-rose-50/70 p-3 dark:border-rose-900/40 dark:bg-rose-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-rose-700 dark:text-rose-400">
                Estimated purchase cost of written-off stock
              </span>

              <span className="text-sm font-bold text-rose-700 dark:text-rose-400">
                {formatCurrency(estimatedCost)}
              </span>
            </div>

            <p className="mt-1 text-[11px] text-rose-600/80 dark:text-rose-400/80">
              Informational estimate using this batch's purchase price.
            </p>
          </div>
        )}

        <div className="md:col-span-2">
          <label className={labelClass}>
            Item notes
          </label>

          <textarea
            rows={2}
            className={inputClass}
            value={item.notes || ""}
            onChange={(event) =>
              update("notes", event.target.value)
            }
            placeholder="Example: Damaged packaging, expired stock, or product contamination..."
            maxLength={500}
            disabled={disabled}
          />
        </div>
      </div>
    </section>
  );
}

// ==================================================
// MAIN FORM
// ==================================================

export default function StockWriteOffForm({
  writeOff = null,
  onCancel,
  onSuccess,
}) {
  const [reason, setReason] = useState(
    writeOff?.reason || ""
  );

  const [notes, setNotes] = useState(
    writeOff?.notes || ""
  );

  const [items, setItems] = useState(() =>
    writeOff?.items?.length
      ? mapWriteOffItems(writeOff.items)
      : [createEmptyItem()]
  );

  const [formError, setFormError] = useState("");

  const {
    data: inventoryResponse,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useInventory();

  const createMutation = useCreateStockWriteOff();
  const updateMutation = useUpdateStockWriteOff();

  const isEditing = Boolean(writeOff?.id);

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending;

  const products = useMemo(
    () => getProducts(inventoryResponse),
    [inventoryResponse]
  );

  useEffect(() => {
    if (!writeOff?.id) return;

    setReason(writeOff.reason || "");
    setNotes(writeOff.notes || "");

    setItems(
      writeOff.items?.length
        ? mapWriteOffItems(writeOff.items)
        : [createEmptyItem()]
    );
  }, [writeOff?.id]);

  // ------------------------------------------------
  // ITEM MANAGEMENT
  // ------------------------------------------------

  const updateItem = (index, updatedItem) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? updatedItem : item
      )
    );
  };

  const addItem = () => {
    setItems((current) => [
      ...current,
      createEmptyItem(),
    ]);

    setFormError("");
  };

  const removeItem = (index) => {
    setItems((current) =>
      current.filter((_, itemIndex) => itemIndex !== index)
    );

    setFormError("");
  };

  // ------------------------------------------------
  // VALIDATION
  // ------------------------------------------------

  const validateForm = () => {
    if (reason.trim().length < 3) {
      return "Reason must contain at least 3 characters.";
    }

    if (reason.trim().length > 500) {
      return "Reason cannot exceed 500 characters.";
    }

    if (notes.length > 1000) {
      return "Notes cannot exceed 1000 characters.";
    }

    if (items.length === 0) {
      return "Add at least one product batch.";
    }

    if (items.length > 100) {
      return "A write-off cannot contain more than 100 items.";
    }

    const selectedBatchIds = new Set();

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];

      if (!item.productId) {
        return `Select a product for item ${index + 1}.`;
      }

      if (!item.productBatchId) {
        return `Select a batch for item ${index + 1}.`;
      }

      if (!isValidQuantity(item.writeOffQuantity)) {
        return `Enter a valid write-off quantity for item ${index + 1}. The quantity must be greater than zero and use up to three decimal places.`;
      }

      if (selectedBatchIds.has(item.productBatchId)) {
        return "A batch can only be added once to a write-off.";
      }

      selectedBatchIds.add(item.productBatchId);

      if ((item.notes || "").length > 500) {
        return `Notes for item ${index + 1} cannot exceed 500 characters.`;
      }
    }

    return "";
  };

  // ------------------------------------------------
  // SUBMIT
  // ------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      toast.error(validationError);
      return;
    }

    const payload = {
      reason: reason.trim(),
      notes: notes.trim() || undefined,
      items: items.map((item) => ({
        productId: item.productId,
        productBatchId: item.productBatchId,
        writeOffQuantity: String(
          item.writeOffQuantity
        ).trim(),
        notes: item.notes?.trim() || undefined,
      })),
    };

    try {
      const response = isEditing
        ? await updateMutation.mutateAsync({
            writeOffId: writeOff.id,
            payload,
          })
        : await createMutation.mutateAsync(payload);

      toast.success(
        isEditing
          ? "Stock write-off draft updated successfully."
          : "Stock write-off draft created successfully."
      );

      onSuccess?.(response);
    } catch (error) {
      const message =
        getInventoryErrorMessage(error) ||
        "Could not save the stock write-off.";

      setFormError(message);
      toast.error(message);
    }
  };

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5"
    >
      {/* FORM HEADER */}

      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
          <ClipboardList size={21} />
        </div>

        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            {isEditing
              ? "Edit stock write-off"
              : "Create stock write-off"}
          </h3>

          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            Record inventory that must be removed due to expiry,
            damage, contamination, or another approved reason.
          </p>
        </div>
      </div>

      {/* REASON AND NOTES */}

      <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className={labelClass}>
              Write-off reason *
            </label>

            <input
              type="text"
              className={inputClass}
              value={reason}
              onChange={(event) =>
                setReason(event.target.value)
              }
              placeholder="Example: Expired medicine disposal"
              maxLength={500}
              disabled={isSaving}
            />
          </div>

          <div>
            <label className={labelClass}>
              General notes
            </label>

            <textarea
              rows={2}
              className={inputClass}
              value={notes}
              onChange={(event) =>
                setNotes(event.target.value)
              }
              placeholder="Optional explanation or disposal reference..."
              maxLength={1000}
              disabled={isSaving}
            />
          </div>
        </div>
      </section>

      {/* PRODUCTS LOADING / ERROR */}

      {productsLoading && (
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 p-4 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
          <Loader2 size={16} className="animate-spin" />
          Loading inventory products...
        </div>
      )}

      {productsError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
          <p className="text-xs text-red-700 dark:text-red-400">
            Could not load inventory products.
          </p>

          <button
            type="button"
            onClick={() => refetchProducts()}
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-red-700 hover:underline dark:text-red-400"
          >
            <RefreshCw size={13} />
            Retry
          </button>
        </div>
      )}

      {!productsLoading &&
        !productsError &&
        products.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
            No inventory products were returned.
          </div>
        )}

      {/* WRITE-OFF ITEMS */}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
              Products and batches
            </h4>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Each batch can only appear once.
            </p>
          </div>

          <button
            type="button"
            onClick={addItem}
            disabled={isSaving || items.length >= 100}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} />
            Add product batch
          </button>
        </div>

        <div className="space-y-4">
          {items.map((item, index) => (
            <StockWriteOffItemForm
              key={index}
              index={index}
              item={item}
              products={products}
              onChange={(updatedItem) =>
                updateItem(index, updatedItem)
              }
              onRemove={() => removeItem(index)}
              canRemove={items.length > 1}
              disabled={isSaving}
            />
          ))}
        </div>
      </div>

      {/* FORM ERROR */}

      {formError && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 dark:border-red-900/50 dark:bg-red-950/20">
          <AlertCircle
            size={16}
            className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
          />

          <p className="text-xs leading-5 text-red-700 dark:text-red-400">
            {formError}
          </p>
        </div>
      )}

      {/* FOOTER */}

      <div className="flex flex-col-reverse gap-2 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end dark:border-gray-800">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={
            isSaving ||
            productsLoading ||
            productsError ||
            products.length === 0
          }
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={16} />
              {isEditing
                ? "Save changes"
                : "Save draft"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
