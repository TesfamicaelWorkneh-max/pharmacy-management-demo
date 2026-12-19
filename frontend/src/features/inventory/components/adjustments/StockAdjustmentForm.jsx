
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
  TrendingUp,
} from "lucide-react";

import Select from "@/components/ui/Select";

import {
  useInventory,
  useInventoryBatches,
  useCreateStockAdjustment,
  useUpdateStockAdjustment,
} from "../../hooks/useInventory";

import {
  formatQuantity,
  getInventoryErrorMessage,
} from "../../utils/inventory.utils";

// ==================================================
// HELPERS
// ==================================================

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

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
  countedQuantity: "",
  notes: "",
});

const mapAdjustmentItems = (items = []) =>
  items.map((item) => ({
    productId:
      item.productId ||
      item.product?.id ||
      "",
    productBatchId:
      item.productBatchId ||
      item.batchId ||
      item.productBatch?.id ||
      item.batch?.id ||
      "",
    countedQuantity: item.countedQuantity ?? "",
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

  return Number.isFinite(Number(normalized));
};

// ==================================================
// BATCH ITEM FORM
// ==================================================

function StockAdjustmentItemForm({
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
    const remaining = Number(batch.remainingQuantity || 0);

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
        `Stock: ${formatQuantity(remaining)}`,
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

  const countedQuantity = Number(
    item.countedQuantity || 0
  );

  const hasCount =
    item.countedQuantity !== "" &&
    item.countedQuantity !== null &&
    item.countedQuantity !== undefined;

  const difference = countedQuantity - systemQuantity;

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
      countedQuantity: "",
    });
  };

  const selectBatch = (option) => {
    update("productBatchId", option?.value || "");
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      {/* HEADER */}

      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
            <Package size={17} />
          </div>

          <div>
            <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
              Adjustment item {index + 1}
            </h4>

            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              Select a product batch and enter the physical count.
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
                className="inline-flex items-center gap-1 text-[11px] font-medium text-green-700 hover:underline dark:text-green-400"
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
                System quantity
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

      {/* COUNTED QUANTITY */}

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className={labelClass}>
            Physical counted quantity *
          </label>

          <input
            type="number"
            min="0"
            step="0.001"
            max="99999999999.999"
            className={inputClass}
            value={item.countedQuantity ?? ""}
            onChange={(event) =>
              update("countedQuantity", event.target.value)
            }
            placeholder="Enter actual quantity"
            disabled={disabled || !selectedBatch}
          />

          <p className="mt-1 text-[11px] text-gray-400">
            Quantity must be in {getBaseUnitLabel(selectedProduct)}.
            Maximum three decimal places.
          </p>
        </div>

        <div>
          <label className={labelClass}>
            Quantity difference
          </label>

          <div className="flex min-h-[42px] items-center rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-gray-700 dark:bg-gray-950">
            {!selectedBatch || !hasCount ? (
              <span className="text-sm text-gray-400">
                Enter the physical count to see the difference.
              </span>
            ) : difference > 0 ? (
              <span className="inline-flex items-center gap-2 text-sm font-bold text-green-700 dark:text-green-400">
                <TrendingUp size={16} />
                +{formatQuantity(difference)} increase
              </span>
            ) : difference < 0 ? (
              <span className="inline-flex items-center gap-2 text-sm font-bold text-red-700 dark:text-red-400">
                <TrendingDown size={16} />
                {formatQuantity(difference)} decrease
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-sm font-bold text-gray-600 dark:text-gray-300">
                <CheckCircle2 size={16} />
                No difference
              </span>
            )}
          </div>
        </div>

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
            placeholder="Optional notes about this batch count..."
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

export default function StockAdjustmentForm({
  adjustment = null,
  onCancel,
  onSuccess,
}) {
  const [reason, setReason] = useState(
    adjustment?.reason || ""
  );

  const [notes, setNotes] = useState(
    adjustment?.notes || ""
  );

  const [items, setItems] = useState(() =>
    adjustment?.items?.length
      ? mapAdjustmentItems(adjustment.items)
      : [createEmptyItem()]
  );

  const [formError, setFormError] = useState("");

  const {
    data: inventoryResponse,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useInventory();

  const createMutation = useCreateStockAdjustment();
  const updateMutation = useUpdateStockAdjustment();

  const isEditing = Boolean(adjustment?.id);

  const isSaving =
    createMutation.isPending ||
    updateMutation.isPending;

  const products = useMemo(
    () => getProducts(inventoryResponse),
    [inventoryResponse]
  );

  useEffect(() => {
    if (!adjustment?.id) return;

    setReason(adjustment.reason || "");
    setNotes(adjustment.notes || "");

    setItems(
      adjustment.items?.length
        ? mapAdjustmentItems(adjustment.items)
        : [createEmptyItem()]
    );
  }, [adjustment?.id]);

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
      return "An adjustment cannot contain more than 100 items.";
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

      if (!isValidQuantity(item.countedQuantity)) {
        return `Enter a valid counted quantity for item ${index + 1}. Use up to three decimal places.`;
      }

      if (selectedBatchIds.has(item.productBatchId)) {
        return "A batch can only be added once to an adjustment.";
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
        countedQuantity: String(item.countedQuantity).trim(),
        notes: item.notes?.trim() || undefined,
      })),
    };

    try {
      const response = isEditing
        ? await updateMutation.mutateAsync({
            adjustmentId: adjustment.id,
            payload,
          })
        : await createMutation.mutateAsync(payload);

      toast.success(
        isEditing
          ? "Stock adjustment draft updated successfully."
          : "Stock adjustment draft created successfully."
      );

      onSuccess?.(response);
    } catch (error) {
      const message =
        getInventoryErrorMessage(error) ||
        "Could not save the stock adjustment.";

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
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400">
          <ClipboardList size={21} />
        </div>

        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            {isEditing
              ? "Edit stock adjustment"
              : "Create stock adjustment"}
          </h3>

          <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">
            Record the actual physical quantities and compare
            them with the current system stock.
          </p>
        </div>
      </div>

      {/* REASON AND NOTES */}

      <section className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className={labelClass}>
              Adjustment reason *
            </label>

            <input
              type="text"
              className={inputClass}
              value={reason}
              onChange={(event) =>
                setReason(event.target.value)
              }
              placeholder="Example: Physical stock count correction"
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
              placeholder="Optional explanation for this adjustment..."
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

      {/* EMPTY INVENTORY MESSAGE */}

      {!productsLoading &&
        !productsError &&
        products.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
            No inventory products were returned.
          </div>
        )}

      {/* ADJUSTMENT ITEMS */}

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-white">
              Product batches
            </h4>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Each batch can only appear once.
            </p>
          </div>

          <button
            type="button"
            onClick={addItem}
            disabled={isSaving || items.length >= 100}
            className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={15} />
            Add product batch
          </button>
        </div>

        <div className="space-y-4">
          {items.map((item, index) => (
            <StockAdjustmentItemForm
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
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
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
