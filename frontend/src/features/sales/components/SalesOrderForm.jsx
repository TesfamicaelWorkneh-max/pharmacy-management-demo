
"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import Select from "@/components/ui/Select";
import { useAllProducts } from "@/features/products/hooks/useProducts";
import { useCreateSalesOrder } from "@/features/sales/hooks/useSales";

const createEmptyItem = () => ({
  productId: "",
  productUnitId: "",
  quantity: "1",
});

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-blue-400";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

function getSellableUnits(product) {
  return (product?.units ?? []).filter(
    (unit) => unit.isActive && unit.isSellable
  );
}

function getProductDescription(product) {
  const medicine = product?.medicineDetails;

  if (medicine) {
    return [
      medicine.genericName,
      medicine.strength,
      medicine.dosageForm,
    ]
      .filter(Boolean)
      .join(" · ");
  }

  return product?.category?.name || "";
}

export default function SalesOrderForm({
  onCancel,
  onSuccess,
}) {
  const [items, setItems] = useState([createEmptyItem()]);
  const [sellerNotes, setSellerNotes] = useState("");
  const [formError, setFormError] = useState("");

  // Load ALL products without pagination.
  const {
    data: productsResponse,
    isLoading: isLoadingProducts,
    isError: isProductsError,
    error: productsError,
  } = useAllProducts();

  const createOrderMutation = useCreateSalesOrder();

  const products = useMemo(() => {
    const allProducts = Array.isArray(productsResponse)
      ? productsResponse
      : productsResponse?.products ?? [];

    return allProducts.filter(
      (product) =>
        product.isActive &&
        getSellableUnits(product).length > 0
    );
  }, [productsResponse]);

  const productOptions = useMemo(() => {
    return products.map((product) => ({
      value: product.id,
      label: `${product.name} (${product.sku})${
        getProductDescription(product)
          ? ` — ${getProductDescription(product)}`
          : ""
      }`,
    }));
  }, [products]);

  const getProduct = (productId) =>
    products.find((product) => product.id === productId);

  const updateItem = (index, updates) => {
    setItems((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, ...updates }
          : item
      )
    );

    setFormError("");
  };

  const handleProductChange = (index, option) => {
    const productId = option?.value ?? "";
    const product = getProduct(productId);
    const firstUnit = getSellableUnits(product)[0];

    updateItem(index, {
      productId,
      productUnitId: firstUnit?.id ?? "",
      quantity: "1",
    });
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

  const validateForm = () => {
    if (items.length === 0) {
      return "Add at least one product to the order.";
    }

    const productIds = items.map((item) => item.productId);

    if (productIds.some((id) => !id)) {
      return "Select a product for every order item.";
    }

    if (new Set(productIds).size !== productIds.length) {
      return "A product can only appear once in an order. Remove the existing item before adding it again.";
    }

    for (const item of items) {
      const product = getProduct(item.productId);

      if (!product) {
        return "One of the selected products is unavailable.";
      }

      const unit = getSellableUnits(product).find(
        (availableUnit) =>
          availableUnit.id === item.productUnitId
      );

      if (!unit) {
        return `Select a valid selling unit for ${product.name}.`;
      }

      const quantity = item.quantity.trim();

      if (
        !/^\d{1,11}(\.\d{1,3})?$/.test(quantity) ||
        Number(quantity) <= 0
      ) {
        return `Enter a valid positive quantity for ${product.name}. Maximum 3 decimal places are allowed.`;
      }
    }

    if (sellerNotes.trim().length > 500) {
      return "Seller notes cannot exceed 500 characters.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    setFormError("");

    const payload = {
      items: items.map((item) => ({
        productId: item.productId,
        productUnitId: item.productUnitId,
        quantity: item.quantity.trim(),
      })),
    };

    if (sellerNotes.trim()) {
      payload.sellerNotes = sellerNotes.trim();
    }

    try {
      const order = await createOrderMutation.mutateAsync(payload);

      onSuccess?.(order);
    } catch (error) {
      const message = getErrorMessage(error);

      setFormError(message);
      toast.error(message);
    }
  };

  const isSubmitting = createOrderMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* HEADER */}

      <div>
        <div className="flex items-center gap-2">
          <ShoppingCart className="h-5 w-5 text-blue-600" />

          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Create sales order
          </h2>
        </div>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Add the products and quantities requested for this sale.
        </p>
      </div>

      {/* PRODUCT LOADING */}

      {isLoadingProducts && (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 p-6 text-sm text-gray-500 dark:border-gray-700">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading products...
        </div>
      )}

      {/* PRODUCT ERROR */}

      {isProductsError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            Could not load products.
          </div>

          <p className="mt-1">
            {getErrorMessage(productsError)}
          </p>
        </div>
      )}

      {/* ORDER ITEMS */}

      {!isLoadingProducts && !isProductsError && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900 dark:text-gray-100">
                Order items
              </h3>

              <p className="text-xs text-gray-500">
                {items.length} item{items.length === 1 ? "" : "s"}
              </p>
            </div>

            <button
              type="button"
              onClick={addItem}
              disabled={isSubmitting || products.length === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-blue-900 dark:text-blue-400 dark:hover:bg-blue-950/40"
            >
              <Plus className="h-4 w-4" />
              Add product
            </button>
          </div>

          {products.length === 0 && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
              No active products with sellable units are currently available.
            </div>
          )}

          {items.map((item, index) => {
            const selectedProduct = getProduct(item.productId);

            const availableUnits =
              getSellableUnits(selectedProduct);

            const duplicateProduct = items.some(
              (otherItem, otherIndex) =>
                otherIndex !== index &&
                otherItem.productId === item.productId &&
                Boolean(item.productId)
            );

            const availableProductOptions = productOptions.map(
              (option) => ({
                ...option,
                isDisabled: items.some(
                  (otherItem, otherIndex) =>
                    otherIndex !== index &&
                    otherItem.productId === option.value
                ),
              })
            );

            const unitOptions = availableUnits.map((unit) => ({
              value: unit.id,
              label: `${unit.name} (${unit.abbreviation})${
                unit.isBaseUnit ? " — Base unit" : ""
              }`,
            }));

            const selectedUnit = availableUnits.find(
              (unit) => unit.id === item.productUnitId
            );

            return (
              <div
                key={index}
                className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                    Item {index + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={isSubmitting || items.length === 1}
                    title={
                      items.length === 1
                        ? "An order must contain at least one item"
                        : "Remove item"
                    }
                    className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-red-950/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {/* PRODUCT */}

                  <div className="md:col-span-2">
                    <Select
                      label="Product *"
                      options={availableProductOptions}
                      value={
                        availableProductOptions.find(
                          (option) => option.value === item.productId
                        ) ?? null
                      }
                      onChange={(option) =>
                        handleProductChange(index, option)
                      }
                      isDisabled={isSubmitting}
                      isClearable
                      placeholder="Search and select a product..."
                      noOptionsMessage={() => "No products found"}
                    />

                    {selectedProduct && (
                      <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span>
                          SKU: {selectedProduct.sku}
                        </span>

                        {selectedProduct.category?.name && (
                          <span>
                            · {selectedProduct.category.name}
                          </span>
                        )}
                      </div>
                    )}

                    {duplicateProduct && (
                      <p className="mt-2 text-xs text-red-600">
                        This product is already in the order.
                      </p>
                    )}
                  </div>

                  {/* UNIT */}

                  <div>
                    <Select
                      label="Selling unit *"
                      options={unitOptions}
                      value={
                        unitOptions.find(
                          (option) =>
                            option.value === item.productUnitId
                        ) ?? null
                      }
                      onChange={(option) =>
                        updateItem(index, {
                          productUnitId: option?.value ?? "",
                        })
                      }
                      isDisabled={isSubmitting || !selectedProduct}
                      isClearable
                      placeholder="Select a selling unit..."
                      noOptionsMessage={() =>
                        "No sellable units available"
                      }
                    />

                    {selectedUnit && (
                      <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        1 selected unit ={" "}
                        {selectedUnit.conversionToBaseUnit} base units
                      </p>
                    )}
                  </div>

                  {/* QUANTITY */}

                  <div>
                    <label
                      htmlFor={`quantity-${index}`}
                      className={labelClass}
                    >
                      Quantity <span className="text-red-500">*</span>
                    </label>

                    <input
                      id={`quantity-${index}`}
                      type="number"
                      min="0.001"
                      step="0.001"
                      max="99999999999.999"
                      value={item.quantity}
                      disabled={isSubmitting}
                      onChange={(event) =>
                        updateItem(index, {
                          quantity: event.target.value,
                        })
                      }
                      placeholder="Enter quantity"
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SELLER NOTES */}

      <div>
        <label
          htmlFor="seller-notes"
          className={labelClass}
        >
          Seller notes
        </label>

        <textarea
          id="seller-notes"
          rows={3}
          maxLength={500}
          value={sellerNotes}
          disabled={isSubmitting}
          onChange={(event) => {
            setSellerNotes(event.target.value);
            setFormError("");
          }}
          placeholder="Optional notes for the cashier..."
          className={inputClass}
        />

        <p className="mt-1 text-right text-xs text-gray-400">
          {sellerNotes.length}/500
        </p>
      </div>

      {/* FORM ERROR */}

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* ACTIONS */}

      <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 sm:flex-row sm:justify-end dark:border-gray-700">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Cancel
          </button>
        )}

        <button
          type="submit"
          disabled={
            isSubmitting ||
            isLoadingProducts ||
            isProductsError ||
            products.length === 0
          }
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating order...
            </>
          ) : (
            <>
              <ShoppingCart className="h-4 w-4" />
              Create sales order
            </>
          )}
        </button>
      </div>
    </form>
  );
}
