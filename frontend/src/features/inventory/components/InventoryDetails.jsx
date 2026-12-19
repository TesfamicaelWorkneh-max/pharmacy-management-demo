
"use client";

import * as Dialog from "@radix-ui/react-dialog";

import {
  X,
  Package,
  Boxes,
  CalendarDays,
  RefreshCw,
  AlertCircle,
  ShieldCheck,
  Warehouse,
  Wallet,
  ShoppingBag,
  Tag,
  Pill,
  Droplets,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from "lucide-react";

import {
  formatCurrency,
  formatQuantity,
  formatInventoryDate,
  formatInventoryDateTime,
  formatBatchStatus,
  getExpiryLabel,
} from "../utils/inventory.utils";

// ==================================================
// HELPERS
// ==================================================

const getBatchStatusStyles = (batch) => {
  if (batch.isExpired || batch.status === "EXPIRED") {
    return "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400";
  }

  switch (batch.status) {
    case "ACTIVE":
      if (batch.isSellable) {
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";
      }

      return "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300";

    case "QUARANTINED":
      return "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";

    case "RECALLED":
      return "bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400";

    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300";
  }
};

const getBatchAvailability = (batch) => {
  if (batch.isExpired || batch.status === "EXPIRED") {
    return "Expired";
  }

  if (batch.status === "RECALLED") {
    return "Recalled";
  }

  if (batch.status === "QUARANTINED") {
    return "Quarantined";
  }

  if (batch.isSellable) {
    return "Sellable";
  }

  return "Unavailable";
};

const getProductProfile = (product) => {
  return (
    product.category?.productProfile ||
    product.productProfile ||
    "GENERAL"
  );
};

// ==================================================
// SMALL COMPONENTS
// ==================================================

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
        {value ?? "—"}
      </p>
    </div>
  );
}

function InventoryMetric({
  label,
  value,
  description,
  icon: Icon,
  color = "blue",
}) {
  const colors = {
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400",
    green:
      "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
    amber:
      "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
    gray: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {label}
        </p>

        <div className={`rounded-lg p-2 ${colors[color]}`}>
          <Icon size={17} />
        </div>
      </div>

      <p className="mt-3 text-xl font-bold tabular-nums text-gray-900 dark:text-white">
        {value}
      </p>

      {description && (
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {description}
        </p>
      )}
    </div>
  );
}

function BatchStatusBadge({ batch }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${getBatchStatusStyles(batch)}`}
    >
      {formatBatchStatus(batch.status)}
    </span>
  );
}

function AvailabilityBadge({ batch }) {
  const availability = getBatchAvailability(batch);

  const styles = {
    Sellable:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    Expired:
      "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    Recalled:
      "bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400",
    Quarantined:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    Unavailable:
      "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${styles[availability]}`}
    >
      {availability}
    </span>
  );
}

function LoadingBlock() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-28 rounded-xl bg-gray-100 dark:bg-gray-800"
          />
        ))}
      </div>

      <div className="h-48 rounded-xl bg-gray-100 dark:bg-gray-800" />
      <div className="h-48 rounded-xl bg-gray-100 dark:bg-gray-800" />
    </div>
  );
}

// ==================================================
// PRODUCT PROFILE DETAILS
// ==================================================

function ProductProfileDetails({ product }) {
  const profile = getProductProfile(product);

  if (profile === "MEDICINE" && product.medicineDetails) {
    const medicine = product.medicineDetails;

    return (
      <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
        <div className="mb-4 flex items-center gap-2">
          <Pill size={18} className="text-blue-600 dark:text-blue-400" />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Medicine information
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          <DetailItem
            label="Generic name"
            value={medicine.genericName}
          />

          <DetailItem
            label="Strength"
            value={medicine.strength}
          />

          <DetailItem
            label="Dosage form"
            value={medicine.dosageForm}
          />

          <DetailItem
            label="Prescription"
            value={
              medicine.requiresPrescription
                ? "Required"
                : "Not required"
            }
          />
        </div>
      </div>
    );
  }

  if (profile === "COSMETIC" && product.cosmeticDetails) {
    const cosmetic = product.cosmeticDetails;

    return (
      <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
        <div className="mb-4 flex items-center gap-2">
          <Droplets
            size={18}
            className="text-blue-600 dark:text-blue-400"
          />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Cosmetic information
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
          <DetailItem
            label="Product type"
            value={cosmetic.productType}
          />

          <DetailItem
            label="Skin type"
            value={cosmetic.skinType}
          />

          <DetailItem
            label="Hair type"
            value={cosmetic.hairType}
          />

          <DetailItem
            label="Ingredients"
            value={cosmetic.ingredients}
          />

          <DetailItem
            label="Shade"
            value={cosmetic.shade}
          />

          <DetailItem
            label="Net content"
            value={
              cosmetic.netContent
                ? `${cosmetic.netContent} ${cosmetic.netContentUnit || ""}`.trim()
                : "—"
            }
          />
        </div>
      </div>
    );
  }

  return null;
}

// ==================================================
// PRODUCT INFORMATION
// ==================================================

function ProductInformation({ product }) {
  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
        <div className="mb-4 flex items-center gap-2">
          <Package size={18} className="text-blue-600 dark:text-blue-400" />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Product information
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          <DetailItem label="Product name" value={product.name} />

          <DetailItem label="SKU" value={product.sku} />

          <DetailItem
            label="Category"
            value={product.category?.name}
          />

          <DetailItem
            label="Subcategory"
            value={product.subcategory?.name}
          />

          <DetailItem
            label="Brand"
            value={product.brand?.name}
          />

          <DetailItem
            label="Product profile"
            value={getProductProfile(product)}
          />

          <DetailItem
            label="Reorder level"
            value={formatQuantity(product.reorderLevel ?? 0)}
          />

          <DetailItem
            label="Product status"
            value={product.isActive ? "Active" : "Inactive"}
          />
        </div>
      </div>

      <ProductProfileDetails product={product} />
    </div>
  );
}

// ==================================================
// PRODUCT UNITS
// ==================================================

function ProductUnits({ units = [] }) {
  if (!units.length) return null;

  return (
    <div className="rounded-xl border border-gray-200 p-5 dark:border-gray-800">
      <div className="mb-4 flex items-center gap-2">
        <ShoppingBag
          size={18}
          className="text-blue-600 dark:text-blue-400"
        />

        <h3 className="font-semibold text-gray-900 dark:text-white">
          Product units
        </h3>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[550px] text-left">
          <thead className="bg-gray-50 text-xs font-semibold uppercase text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
            <tr>
              <th className="px-3 py-3">Unit</th>
              <th className="px-3 py-3 text-right">Conversion</th>
              <th className="px-3 py-3 text-center">Base unit</th>
              <th className="px-3 py-3 text-center">Sellable</th>
              <th className="px-3 py-3 text-center">Purchasable</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {units.map((unit) => (
              <tr key={unit.id}>
                <td className="px-3 py-3">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {unit.name}
                  </p>

                  {unit.abbreviation && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {unit.abbreviation}
                    </p>
                  )}
                </td>

                <td className="px-3 py-3 text-right text-sm tabular-nums text-gray-700 dark:text-gray-300">
                  {formatQuantity(unit.conversionToBaseUnit)}
                </td>

                <td className="px-3 py-3 text-center">
                  {unit.isBaseUnit ? (
                    <CheckCircle2
                      size={17}
                      className="mx-auto text-emerald-600"
                    />
                  ) : (
                    "—"
                  )}
                </td>

                <td className="px-3 py-3 text-center">
                  {unit.isSellable ? (
                    <CheckCircle2
                      size={17}
                      className="mx-auto text-emerald-600"
                    />
                  ) : (
                    <XCircle
                      size={17}
                      className="mx-auto text-gray-400"
                    />
                  )}
                </td>

                <td className="px-3 py-3 text-center">
                  {unit.isPurchasable ? (
                    <CheckCircle2
                      size={17}
                      className="mx-auto text-emerald-600"
                    />
                  ) : (
                    <XCircle
                      size={17}
                      className="mx-auto text-gray-400"
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================================================
// BATCH SELLING PRICES
// ==================================================

function BatchUnitPrices({ batch, units = [] }) {
  const prices = batch.unitPrices ?? [];

  if (!prices.length) return null;

  return (
    <div className="mt-3 rounded-lg bg-gray-50 p-3 dark:bg-gray-800/60">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
        <Tag size={13} />
        Unit selling prices
      </p>

      <div className="flex flex-wrap gap-2">
        {prices.map((price) => {
          const unit = units.find(
            (item) => item.id === price.productUnitId,
          );

          return (
            <div
              key={price.id}
              className="rounded-md border border-gray-200 bg-white px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-900"
            >
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {unit?.name || "Unit"}
              </p>

              <p className="text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                {formatCurrency(price.sellingPrice)}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ==================================================
// BATCH TABLE
// ==================================================

function BatchTable({ batches = [], units = [] }) {
  if (!batches.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 px-6 py-12 text-center dark:border-gray-700">
        <Boxes size={30} className="mb-3 text-gray-400" />

        <p className="font-medium text-gray-800 dark:text-gray-200">
          No batches available
        </p>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Stock batches for this product will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
      <table className="w-full min-w-[1050px] text-left">
        <thead className="bg-gray-50 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:bg-gray-800/70 dark:text-gray-400">
          <tr>
            <th className="px-4 py-3">Batch</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3 text-right">Received</th>
            <th className="px-4 py-3 text-right">Remaining</th>
            <th className="px-4 py-3 text-right">Purchase price</th>
            <th className="px-4 py-3 text-right">Selling price</th>
            <th className="px-4 py-3">Expiry date</th>
            <th className="px-4 py-3">Availability</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
          {batches.map((batch) => (
            <tr
              key={batch.id}
              className="align-top hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
            >
              <td className="px-4 py-4">
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {batch.batchNumber || "—"}
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Received: {formatInventoryDateTime(batch.receivedAt)}
                </p>
              </td>

              <td className="px-4 py-4">
                <BatchStatusBadge batch={batch} />
              </td>

              <td className="px-4 py-4 text-right text-sm tabular-nums text-gray-700 dark:text-gray-300">
                {formatQuantity(batch.quantityReceived)}
              </td>

              <td className="px-4 py-4 text-right">
                <span className="text-sm font-semibold tabular-nums text-gray-900 dark:text-gray-100">
                  {formatQuantity(batch.remainingQuantity)}
                </span>
              </td>

              <td className="px-4 py-4 text-right text-sm tabular-nums text-gray-700 dark:text-gray-300">
                {formatCurrency(batch.purchasePrice)}
              </td>

              <td className="px-4 py-4 text-right">
                <p className="text-sm font-medium tabular-nums text-gray-900 dark:text-gray-100">
                  {formatCurrency(batch.sellingPrice)}
                </p>

                <BatchUnitPrices batch={batch} units={units} />
              </td>

              <td className="px-4 py-4">
                <p className="whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                  {formatInventoryDate(batch.expiryDate)}
                </p>

                {batch.expiryDate && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {getExpiryLabel(batch)}
                  </p>
                )}
              </td>

              <td className="px-4 py-4">
                <AvailabilityBadge batch={batch} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ==================================================
// INVENTORY SUMMARY
// ==================================================

function ProductInventorySummary({ inventory }) {
  const physicalStock = inventory?.physicalStock ?? 0;
  const sellableStock = inventory?.sellableStock ?? 0;
  const unavailableStock = inventory?.unavailableStock ?? 0;

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <InventoryMetric
        label="Physical stock"
        value={formatQuantity(physicalStock)}
        description="All remaining batch quantities"
        icon={Warehouse}
        color="blue"
      />

      <InventoryMetric
        label="Sellable stock"
        value={formatQuantity(sellableStock)}
        description="Available for sale"
        icon={CheckCircle2}
        color="green"
      />

      <InventoryMetric
        label="Unavailable stock"
        value={formatQuantity(unavailableStock)}
        description="Expired or otherwise unavailable"
        icon={AlertTriangle}
        color="amber"
      />

      <InventoryMetric
        label="Total batches"
        value={formatQuantity(inventory?.totalBatchCount ?? 0)}
        description={`${formatQuantity(inventory?.sellableBatchCount ?? 0)} sellable batches`}
        icon={Boxes}
        color="gray"
      />
    </div>
  );
}

// ==================================================
// INVENTORY VALUATION
// ==================================================

function ProductInventoryValuation({ inventory }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <InventoryMetric
        label="Physical inventory value"
        value={formatCurrency(
          inventory?.physicalInventoryValue ?? 0,
        )}
        description="Value of all remaining stock"
        icon={Wallet}
        color="blue"
      />

      <InventoryMetric
        label="Sellable inventory value"
        value={formatCurrency(
          inventory?.sellableInventoryValue ?? 0,
        )}
        description="Value of sellable stock"
        icon={ShieldCheck}
        color="green"
      />
    </div>
  );
}

// ==================================================
// MAIN COMPONENT
// ==================================================

export default function InventoryDetails({
  product,
  batches = [],
  isPending,
  isFetching,
  isError,
  error,
  onClose,
  onRefresh,
}) {
  const units = product?.units ?? [];

  const hasProduct = Boolean(product);

  return (
    <Dialog.Root
      open={true}
      onOpenChange={(open) => {
        if (!open) onClose?.();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />

        <Dialog.Content
          onOpenAutoFocus={(event) => event.preventDefault()}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[calc(100%-24px)] max-w-6xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl outline-none dark:border-gray-800 dark:bg-gray-950"
        >
          {/* HEADER */}
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-200 px-5 py-4 dark:border-gray-800 sm:px-6">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                <Package size={21} />
              </div>

              <div className="min-w-0">
                <Dialog.Title className="truncate text-lg font-bold text-gray-900 dark:text-white">
                  {product?.name || "Inventory details"}
                </Dialog.Title>

                <Dialog.Description className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Product stock, batches, and inventory valuation.
                </Dialog.Description>

                {product?.sku && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    SKU: {product.sku}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isFetching}
                  title="Refresh inventory details"
                  className="rounded-lg border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  <RefreshCw
                    size={17}
                    className={isFetching ? "animate-spin" : ""}
                  />
                </button>
              )}

              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Close inventory details"
                  className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <X size={20} />
                </button>
              </Dialog.Close>
            </div>
          </div>

          {/* CONTENT */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            {isError && (
              <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-500/20 dark:bg-red-500/10">
                <AlertCircle
                  size={21}
                  className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
                />

                <div>
                  <p className="font-semibold text-red-800 dark:text-red-300">
                    Could not load inventory details.
                  </p>

                  <p className="mt-1 text-sm text-red-700 dark:text-red-400">
                    {error?.message || "Please try again."}
                  </p>

                  {onRefresh && (
                    <button
                      type="button"
                      onClick={onRefresh}
                      className="mt-3 inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-red-700"
                    >
                      <RefreshCw size={13} />
                      Try again
                    </button>
                  )}
                </div>
              </div>
            )}

            {!isError && (isPending || !hasProduct) && (
              <LoadingBlock />
            )}

            {!isError && !isPending && hasProduct && (
              <div className="space-y-6">
                {/* STOCK METRICS */}
                <section>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900 dark:text-white">
                      Stock overview
                    </h3>

                    {isFetching && (
                      <span className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400">
                        <RefreshCw
                          size={13}
                          className="animate-spin"
                        />
                        Updating
                      </span>
                    )}
                  </div>

                  <ProductInventorySummary
                    inventory={product.inventory}
                  />
                </section>

                {/* VALUATION */}
                <section>
                  <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">
                    Inventory valuation
                  </h3>

                  <ProductInventoryValuation
                    inventory={product.inventory}
                  />
                </section>

                {/* PRODUCT INFORMATION */}
                <section>
                  <h3 className="mb-3 font-semibold text-gray-900 dark:text-white">
                    Product details
                  </h3>

                  <ProductInformation product={product} />
                </section>

                {/* PRODUCT UNITS */}
                <section>
                  <ProductUnits units={units} />
                </section>

                {/* BATCHES */}
                <section className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">
                        Stock batches
                      </h3>

                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Batch-level quantities, prices, expiry dates, and availability.
                      </p>
                    </div>

                    <span className="w-fit rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      {formatQuantity(batches.length)} batches
                    </span>
                  </div>

                  {isPending && (
                    <div className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      Loading batches...
                    </div>
                  )}

                  {!isPending && (
                    <BatchTable
                      batches={batches}
                      units={units}
                    />
                  )}
                </section>

                {/* FOOTER NOTE */}
                <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-4 dark:bg-blue-500/10">
                  <Clock
                    size={17}
                    className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
                  />

                  <p className="text-xs leading-5 text-blue-800 dark:text-blue-300">
                    Inventory quantities, sellability, expiry status, and
                    inventory values are calculated by the backend using
                    Addis Ababa business time. Stock quantities are displayed
                    in base units.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* FOOTER */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 px-5 py-3 dark:border-gray-800 sm:px-6">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Inventory details
            </p>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700 dark:bg-white dark:text-gray-900 dark:hover:bg-gray-200"
            >
              Close
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
