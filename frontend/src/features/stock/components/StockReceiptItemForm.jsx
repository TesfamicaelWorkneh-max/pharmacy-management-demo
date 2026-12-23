
"use client";

import Select from "@/components/ui/Select";
import { Package, Trash2, CalendarDays, X } from "lucide-react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

const getProductUnits = (product) =>
  product?.units ??
  product?.productUnits ??
  product?.productUnit ??
  [];

const getUnitLabel = (unit) =>
  unit?.name || unit?.unitName || unit?.unit?.name || "Unit";

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/10 dark:border-gray-700 dark:bg-gray-950 dark:text-white";

const labelClass =
  "mb-1.5 block text-xs font-semibold text-gray-600 dark:text-gray-300";

const currency = (value) =>
  new Intl.NumberFormat("en-ET", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const formatQuantity = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

const parseDate = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const date = new Date(`${value.toString().slice(0, 10)}T00:00:00`);

  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDateForPayload = (date) => {
  if (!date) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function StockReceiptItemForm({
  index,
  item,
  products = [],
  onChange,
  onRemove,
  canRemove = true,
  mode = "request",
}) {
  const isReceiving = mode === "receiving";

  const selectedProduct =
    products.find((product) => product.id === item.productId) ||
    item.product ||
    null;

  const units = getProductUnits(selectedProduct);

  const activeUnits = units.filter(
    (unit) => unit.isActive !== false
  );

  const selectedPurchaseUnit = activeUnits.find(
    (unit) => unit.id === item.purchaseUnitId
  );

  const productOptions = products.map((product) => ({
    value: product.id,
    label: `${product.name}${product.sku ? ` (${product.sku})` : ""}`,
  }));

  const unitOptions = activeUnits.map((unit) => ({
    value: unit.id,
    label: getUnitLabel(unit),
  }));

  // ------------------------------------------------
  // GENERAL HELPERS
  // ------------------------------------------------

  const update = (field, value) => {
    onChange({
      ...item,
      [field]: value,
    });
  };

  const selectProduct = (option) => {
    const product = products.find(
      (entry) => entry.id === option?.value
    );

    onChange({
      ...item,
      productId: product?.id || "",
      purchaseUnitId: "",
      requestedQuantity: "",
      receivedQuantity: "",
      batchNumber: "",
      purchasePricePerPurchaseUnit: "",
      expiryDate: "",
      unitPrices: [],
    });
  };

  // ------------------------------------------------
  // EXPIRY DATE
  // ------------------------------------------------

  const expiryDate = parseDate(item.expiryDate);

  const handleExpiryDateChange = (date) => {
    update("expiryDate", formatDateForPayload(date));
  };

  // ------------------------------------------------
  // SELLING PRICE HELPERS
  // ------------------------------------------------

  const updateUnitPrice = (unitId, price) => {
    const current = item.unitPrices || [];

    const exists = current.some(
      (entry) => entry.productUnitId === unitId
    );

    const next = exists
      ? current.map((entry) =>
          entry.productUnitId === unitId
            ? {
                ...entry,
                sellingPrice: price,
              }
            : entry
        )
      : [
          ...current,
          {
            productUnitId: unitId,
            sellingPrice: price,
          },
        ];

    update("unitPrices", next);
  };

  const getUnitPrice = (unitId) =>
    (item.unitPrices || []).find(
      (entry) => entry.productUnitId === unitId
    )?.sellingPrice ?? "";

  // ------------------------------------------------
  // CALCULATIONS
  // ------------------------------------------------

  const requestedQuantity = Number(
    item.requestedQuantity || 0
  );

  const receivedQuantity = Number(
    item.receivedQuantity || 0
  );

  const purchasePrice = Number(
    item.purchasePricePerPurchaseUnit || 0
  );

  const itemTotal = receivedQuantity * purchasePrice;

  const shortage = Math.max(
    requestedQuantity - receivedQuantity,
    0
  );

  const extraQuantity = Math.max(
    receivedQuantity - requestedQuantity,
    0
  );

  const hasReceivedQuantity =
    item.receivedQuantity !== "" &&
    item.receivedQuantity !== null &&
    item.receivedQuantity !== undefined;

  // ------------------------------------------------
  // RENDER
  // ------------------------------------------------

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
              Product line {index + 1}
            </h4>

            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {isReceiving
                ? "Record the actual supplier delivery."
                : "Add a product to the supplier purchase request."}
            </p>
          </div>
        </div>

        {canRemove && !isReceiving && (
          <button
            type="button"
            onClick={onRemove}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Trash2 size={15} />
            Remove
          </button>
        )}
      </div>

      {/* PRODUCT */}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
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
            isClearable={!isReceiving}
            isDisabled={isReceiving}
          />

          {isReceiving && (
            <p className="mt-1 text-[11px] text-gray-400">
              The product is fixed because this delivery belongs to the original purchase request.
            </p>
          )}
        </div>

        {/* PURCHASE UNIT */}

        <div>
          <label className={labelClass}>
            Purchase unit *
          </label>

          {isReceiving ? (
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300">
              {getUnitLabel(selectedPurchaseUnit)}
            </div>
          ) : (
            <Select
              options={unitOptions}
              value={
                unitOptions.find(
                  (option) => option.value === item.purchaseUnitId
                ) || null
              }
              onChange={(option) =>
                update("purchaseUnitId", option?.value || "")
              }
              placeholder={
                selectedProduct
                  ? "Select purchase unit..."
                  : "Select product first"
              }
              isDisabled={!selectedProduct}
              isClearable
            />
          )}
        </div>

        {/* REQUEST MODE */}

        {!isReceiving && (
          <div>
            <label className={labelClass}>
              Requested quantity *
            </label>

            <input
              type="number"
              min="0.001"
              step="0.001"
              className={inputClass}
              value={item.requestedQuantity ?? ""}
              onChange={(event) =>
                update("requestedQuantity", event.target.value)
              }
              placeholder="0.000"
            />
          </div>
        )}

        {/* RECEIVING MODE */}

        {isReceiving && (
          <>
            <div>
              <label className={labelClass}>
                Requested quantity
              </label>

              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-300">
                {formatQuantity(requestedQuantity)}
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Actual received quantity *
              </label>

              <input
                type="number"
                min="0.001"
                step="0.001"
                className={inputClass}
                value={item.receivedQuantity ?? ""}
                onChange={(event) =>
                  update("receivedQuantity", event.target.value)
                }
                placeholder="0.000"
              />
            </div>

            <div>
              <label className={labelClass}>
                Manufacturer batch number *
              </label>

              <input
                className={inputClass}
                value={item.batchNumber || ""}
                onChange={(event) =>
                  update("batchNumber", event.target.value)
                }
                placeholder="Enter batch number"
                maxLength={100}
              />
            </div>

            <div>
              <label className={labelClass}>
                Purchase price per purchase unit *
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                className={inputClass}
                value={item.purchasePricePerPurchaseUnit ?? ""}
                onChange={(event) =>
                  update(
                    "purchasePricePerPurchaseUnit",
                    event.target.value
                  )
                }
                placeholder="0.00"
              />
            </div>

            {/* REACT DATE PICKER */}

            <div>
              <label className={labelClass}>
                Expiry date (if applicable)
              </label>

              <div className="relative">
                <DatePicker
                  selected={expiryDate}
                  onChange={handleExpiryDateChange}
                  dateFormat="dd/MM/yyyy"
                  placeholderText="Select expiry date"
                  showMonthDropdown
                  showYearDropdown
                  dropdownMode="select"
                  minDate={new Date()}
                  isClearable
                  clearButtonClassName="!right-10"
                  customInput={
                    <input
                      type="text"
                      readOnly
                      className={`${inputClass} cursor-pointer pr-10`}
                    />
                  }
                  calendarClassName="stock-expiry-calendar"
                  wrapperClassName="w-full"
                />

                <CalendarDays
                  size={17}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
              </div>

              <p className="mt-1 text-[11px] text-gray-400">
                Leave empty if this product does not expire.
              </p>
            </div>

            <div>
              <label className={labelClass}>
                Product purchase total
              </label>

              <div className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2.5 text-sm font-semibold text-gray-800 dark:border-gray-800 dark:bg-gray-950 dark:text-white">
                {currency(itemTotal)}
              </div>
            </div>
          </>
        )}

        {/* NOTES */}

        <div className="md:col-span-2">
          <label className={labelClass}>
            Item notes / specifications
          </label>

          <textarea
            rows={2}
            className={inputClass}
            value={item.notes || ""}
            onChange={(event) =>
              update("notes", event.target.value)
            }
            placeholder={
              isReceiving
                ? "Optional notes about the delivered product..."
                : "Product specifications or instructions for the supplier..."
            }
            maxLength={500}
          />
        </div>
      </div>

      {/* DELIVERY DIFFERENCE */}

      {isReceiving &&
        hasReceivedQuantity &&
        requestedQuantity > 0 && (
          <div className="mt-4 rounded-xl border border-gray-200 p-3 dark:border-gray-700">
            {receivedQuantity <= 0 ? (
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                No delivered quantity has been recorded.
              </p>
            ) : shortage > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                  Supplier delivery shortage
                </span>

                <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                  {formatQuantity(shortage)}{" "}
                  {getUnitLabel(selectedPurchaseUnit)}
                </span>
              </div>
            ) : extraQuantity > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-blue-700 dark:text-blue-400">
                  Additional quantity received
                </span>

                <span className="text-sm font-bold text-blue-700 dark:text-blue-400">
                  {formatQuantity(extraQuantity)}{" "}
                  {getUnitLabel(selectedPurchaseUnit)}
                </span>
              </div>
            ) : (
              <p className="text-xs font-medium text-green-700 dark:text-green-400">
                Received quantity matches the requested quantity.
              </p>
            )}
          </div>
        )}

      {/* SELLING PRICES: RECEIVING MODE ONLY */}

      {isReceiving && selectedProduct && (
        <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-800">
          <div className="mb-3">
            <h5 className="text-sm font-semibold text-gray-900 dark:text-white">
              Selling prices *
            </h5>

            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Enter the selling price for each active unit, including the base unit.
            </p>
          </div>

          {activeUnits.length === 0 ? (
            <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
              This product has no active configured units. Configure its units in Product Management first.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeUnits.map((unit) => (
                <div key={unit.id}>
                  <label className={labelClass}>
                    {getUnitLabel(unit)}
                    {unit.isBaseUnit || unit.isBase
                      ? " (Base unit)"
                      : ""}
                  </label>

                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    className={inputClass}
                    value={getUnitPrice(unit.id)}
                    onChange={(event) =>
                      updateUnitPrice(
                        unit.id,
                        event.target.value
                      )
                    }
                    placeholder="Selling price"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
