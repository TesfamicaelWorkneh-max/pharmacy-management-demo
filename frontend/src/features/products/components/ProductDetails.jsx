
"use client";

import {
  Package,
  Pill,
  CalendarDays,
  Tag,
  AlertCircle,
  
} from "lucide-react";
import { Layers3 } from "lucide-react";
import AppDialog from "@/components/ui/AppDialog";
import LoadingSkeleton from "@/components/ui/LoadingSkeleton";

import ProductUnitManagement from "./ProductUnitManagement";

// --------------------------------------------------
// FORMATTERS
// --------------------------------------------------

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatQuantity(value) {
  if (value === null || value === undefined) return "—";

  const number = Number(value);

  if (!Number.isFinite(number)) return String(value);

  return number.toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });
}

function formatMoney(value) {
  if (value === null || value === undefined) return "—";

  const number = Number(value);

  if (!Number.isFinite(number)) return String(value);

  return `${number.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`;
}

// --------------------------------------------------
// SHARED DETAIL COMPONENTS
// --------------------------------------------------

function Section({ title, icon: Icon, children }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Icon
          size={17}
          className="text-green-700 dark:text-green-400"
        />

        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          {title}
        </h3>
      </div>

      {children}
    </section>
  );
}

function DetailItem({ label, value }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-gray-100">
        {value || "—"}
      </p>
    </div>
  );
}

function StatusLabel({ status }) {
  const normalizedStatus = String(status || "UNKNOWN").toUpperCase();

  const styles = {
    ACTIVE:
      "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400",

    EXPIRED:
      "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400",

    RECALLED:
      "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",

    QUARANTINED:
      "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",

    INACTIVE:
      "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
        styles[normalizedStatus] ||
        "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
      }`}
    >
      {normalizedStatus}
    </span>
  );
}

// --------------------------------------------------
// PRODUCT OVERVIEW
// --------------------------------------------------

function ProductOverview({ product }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-800/40">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">
          <Package size={22} />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
              {product.name}
            </h3>

            <StatusLabel
              status={product.isActive ? "ACTIVE" : "INACTIVE"}
            />
          </div>

          <p className="mt-1 font-mono text-xs text-gray-500 dark:text-gray-400">
            SKU: {product.sku || "—"}
          </p>

          {product.description && (
            <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
              {product.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-gray-200 pt-4 dark:border-gray-700 sm:grid-cols-3">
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
          value={product.productProfile}
        />

        <DetailItem
          label="Reorder level"
          value={formatQuantity(product.reorderLevel)}
        />

        <DetailItem
          label="Created"
          value={formatDate(product.createdAt)}
        />
      </div>
    </div>
  );
}

// --------------------------------------------------
// MEDICINE INFORMATION
// --------------------------------------------------

function MedicineInformation({ medicine }) {
  if (!medicine) return null;

  return (
    <Section title="Medicine information" icon={Pill}>
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800 sm:grid-cols-3">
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
          label="Prescription required"
          value={medicine.requiresPrescription ? "Yes" : "No"}
        />
      </div>
    </Section>
  );
}

// --------------------------------------------------
// COSMETIC INFORMATION
// --------------------------------------------------

function CosmeticInformation({ cosmetic }) {
  if (!cosmetic) return null;

  return (
    <Section title="Cosmetic information" icon={Tag}>
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800 sm:grid-cols-3">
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
          label="Shade"
          value={cosmetic.shade}
        />

        <DetailItem
          label="Net content"
          value={formatQuantity(cosmetic.netContent)}
        />

        <DetailItem
          label="Content unit"
          value={cosmetic.netContentUnit}
        />

        <div className="col-span-full">
          <DetailItem
            label="Ingredients"
            value={cosmetic.ingredients}
          />
        </div>
      </div>
    </Section>
  );
}

// --------------------------------------------------
// BATCH INVENTORY
// --------------------------------------------------

function BatchInventory({ batches = [], units = [] }) {
  const unitNames = new Map(
    units.map((unit) => [unit.id, unit.name])
  );

  return (
    <Section title="Batch inventory" icon={CalendarDays}>
      {batches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
          <Package
            size={24}
            className="mx-auto mb-2 text-gray-400"
          />

          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            No stock batches yet
          </p>

          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Inventory batches will appear here after stock is received.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {batches.map((batch) => (
            <div
              key={batch.id}
              className="rounded-xl border border-gray-200 p-4 dark:border-gray-800"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {batch.batchNumber || "Unnamed batch"}
                  </p>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Received: {formatDate(batch.receivedAt)}
                  </p>
                </div>

                <StatusLabel status={batch.status} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <DetailItem
                  label="Received quantity"
                  value={formatQuantity(batch.receivedQuantity)}
                />

                <DetailItem
                  label="Remaining quantity"
                  value={formatQuantity(batch.remainingQuantity)}
                />

                <DetailItem
                  label="Purchase price"
                  value={formatMoney(batch.purchasePrice)}
                />

                <DetailItem
                  label="Expiry date"
                  value={formatDate(batch.expiryDate)}
                />
              </div>

              {batch.unitPrices?.length > 0 && (
                <div className="mt-4 border-t border-gray-100 pt-3 dark:border-gray-800">
                  <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    Selling prices
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {batch.unitPrices.map((price) => (
                      <div
                        key={price.id || price.productUnitId}
                        className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800"
                      >
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {unitNames.get(price.productUnitId) || "Unit"}
                        </p>

                        <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-white">
                          {formatMoney(price.sellingPrice)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

// --------------------------------------------------
// PRODUCT DETAILS DIALOG
// --------------------------------------------------

export default function ProductDetails({
  open,
  onOpenChange,
  product,
  isLoading,
  isError,
  error,
  isManager = false,
}) {
  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Product details"
      description="View product information, manage units, and inspect inventory batches."
      maxWidth="max-w-4xl"
    >
      {isLoading ? (
        <div className="space-y-5">
          <LoadingSkeleton rows={5} />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
          <AlertCircle
            size={30}
            className="mb-3 text-red-500"
          />

          <h3 className="font-semibold text-gray-900 dark:text-white">
            Could not load product details
          </h3>

          <p className="mt-2 max-w-md text-sm text-gray-500 dark:text-gray-400">
            {error?.message ||
              "Something went wrong while loading this product."}
          </p>

          <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">
            Use refresh button to retry.
          </p>
        </div>
      ) : product ? (
        <div className="space-y-6">
          <ProductOverview product={product} />

          <MedicineInformation
            medicine={product.medicineDetails}
          />

          <CosmeticInformation
            cosmetic={product.cosmeticDetails}
          />

          <Section
            title="Product units"
            icon={Layers3}
          >
            <ProductUnitManagement
              product={product}
              isManager={isManager}
            />
          </Section>

          <BatchInventory
            batches={product.batches || []}
            units={product.units || []}
          />
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          Select a product to view its details.
        </p>
      )}
    </AppDialog>
  );
}
