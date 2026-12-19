
"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import Select from "@/components/ui/Select";

import { useProducts } from "@/features/products/hooks/useProducts";
import {
  useAddSalesOrderItem,
  useUpdateSalesOrderItem,
  useRemoveSalesOrderItem,
} from "@/features/sales/hooks/useSales";

const getErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Could not update the order.";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

export default function SalesOrderItems({
  order,
  user,
}) {
  const [productId, setProductId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [editingItemId, setEditingItemId] = useState(null);
  const [editingQuantity, setEditingQuantity] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const {
    data: productsResponse,
    isLoading: productsLoading,
  } = useProducts({ page: 1, limit: 100 });

  const products = useMemo(
    () =>
      (productsResponse?.products ?? []).filter(
        (product) =>
          product.isActive &&
          product.units?.some(
            (unit) => unit.isActive && unit.isSellable
          )
      ),
    [productsResponse]
  );

  const selectedProduct = products.find(
    (product) => product.id === productId
  );

  const selectedUnits =
    selectedProduct?.units?.filter(
      (unit) => unit.isActive && unit.isSellable
    ) ?? [];

  // React Select options

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: product.id,
        label: `${product.name} (${product.sku})`,
      })),
    [products]
  );

  const unitOptions = useMemo(
    () =>
      selectedUnits.map((unit) => ({
        value: unit.id,
        label: `${unit.name} (${unit.abbreviation})`,
      })),
    [selectedUnits]
  );

  const isSeller =
    user?.role === "SELLER" &&
    order?.seller?.id === user?.id &&
    ["DRAFT", "RETURNED_TO_SELLER"].includes(order?.status);

  const isAssignedCashier =
    user?.role === "CASHIER" &&
    order?.cashier?.id === user?.id &&
    order?.status === "IN_REVIEW";

  const canEdit = isSeller || isAssignedCashier;

  const addMutation = useAddSalesOrderItem();
  const updateMutation = useUpdateSalesOrderItem();
  const removeMutation = useRemoveSalesOrderItem();

  const busy =
    addMutation.isPending ||
    updateMutation.isPending ||
    removeMutation.isPending;

  // --------------------------------------------------
  // PRODUCT CHANGE
  // --------------------------------------------------

  const handleProductChange = (selected) => {
    const nextId = selected?.value ?? "";

    setProductId(nextId);

    const product = products.find(
      (item) => item.id === nextId
    );

    const firstUnit = product?.units?.find(
      (unit) => unit.isActive && unit.isSellable
    );

    setUnitId(firstUnit?.id ?? "");
    setErrorMessage("");
  };

  // --------------------------------------------------
  // ADD ITEM
  // --------------------------------------------------

  const handleAdd = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!productId || !unitId) {
      setErrorMessage("Select a product and selling unit.");
      return;
    }

    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(quantity.trim()) ||
      Number(quantity) <= 0
    ) {
      setErrorMessage("Enter a valid positive quantity.");
      return;
    }

    try {
      await addMutation.mutateAsync({
        orderId: order.id,
        payload: {
          productId,
          productUnitId: unitId,
          quantity: quantity.trim(),
        },
      });

      toast.success("Order item added.");

      setProductId("");
      setUnitId("");
      setQuantity("1");
    } catch (error) {
      const message = getErrorMessage(error);

      setErrorMessage(message);
      toast.error(message);
    }
  };

  // --------------------------------------------------
  // UPDATE QUANTITY
  // --------------------------------------------------

  const handleUpdate = async (item) => {
    if (
      !/^\d{1,11}(\.\d{1,3})?$/.test(editingQuantity.trim()) ||
      Number(editingQuantity) <= 0
    ) {
      setErrorMessage("Enter a valid positive quantity.");
      return;
    }

    try {
      await updateMutation.mutateAsync({
        orderId: order.id,
        itemId: item.id,
        payload: {
          quantity: editingQuantity.trim(),
        },
      });

      toast.success("Order quantity updated.");

      setEditingItemId(null);
      setEditingQuantity("");
      setErrorMessage("");
    } catch (error) {
      const message = getErrorMessage(error);

      setErrorMessage(message);
      toast.error(message);
    }
  };

  // --------------------------------------------------
  // REMOVE ITEM
  // --------------------------------------------------

  const handleRemove = async (item) => {
    setErrorMessage("");

    try {
      await removeMutation.mutateAsync({
        orderId: order.id,
        itemId: item.id,
      });

      toast.success("Order item removed.");
    } catch (error) {
      const message = getErrorMessage(error);

      setErrorMessage(message);
      toast.error(message);
    }
  };

  if (!canEdit) return null;

  return (
    <div className="space-y-4 rounded-xl border border-gray-200 p-4 dark:border-gray-800">
      <h3 className="font-semibold text-gray-900 dark:text-gray-100">
        Edit order items
      </h3>

      {/* ADD ITEM FORM */}

      <form
        onSubmit={handleAdd}
        className="grid gap-3 sm:grid-cols-4"
      >
        {/* PRODUCT */}

        <div className="sm:col-span-2">
          <Select
            options={productOptions}
            value={
              productOptions.find(
                (option) => option.value === productId
              ) || null
            }
            onChange={handleProductChange}
            isDisabled={busy || productsLoading}
            isLoading={productsLoading}
            isSearchable
            isClearable
            placeholder={
              productsLoading
                ? "Loading products..."
                : "Select product"
            }
          />
        </div>

        {/* SELLING UNIT */}

        <div>
          <Select
            options={unitOptions}
            value={
              unitOptions.find(
                (option) => option.value === unitId
              ) || null
            }
            onChange={(selected) => {
              setUnitId(selected?.value ?? "");
              setErrorMessage("");
            }}
            isDisabled={busy || !selectedProduct}
            isSearchable={false}
            isClearable
            placeholder="Select unit"
          />
        </div>

        {/* QUANTITY + ADD */}

        <div className="flex gap-2">
          <input
            type="number"
            min="0.001"
            step="0.001"
            max="99999999999.999"
            value={quantity}
            disabled={busy}
            onChange={(event) => setQuantity(event.target.value)}
            className={inputClass}
          />

          <button
            type="submit"
            disabled={busy || !productId || !unitId}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {addMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}

            Add
          </button>
        </div>
      </form>

      {/* EXISTING ITEMS */}

      <div className="space-y-3 sm:space-y-0 sm:divide-y sm:divide-gray-100 dark:sm:divide-gray-800">
        {(order.items ?? []).map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-950 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:py-3 dark:sm:bg-transparent"
          >
            {/* MOBILE CARD LAYOUT: stacked; DESKTOP: row */}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="break-words font-medium text-gray-900 dark:text-gray-100">
                  {item.productNameSnapshot ?? item.product?.name}
                </p>

                <p className="mt-1 break-words text-xs text-gray-500">
                  {item.skuSnapshot ?? item.product?.sku}
                  {" · "}
                  {item.unitNameSnapshot ?? item.productUnit?.name}
                  {" "}
                  (
                  {item.unitAbbreviationSnapshot ??
                    item.productUnit?.abbreviation}
                  )
                </p>
              </div>

              {editingItemId === item.id ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    max="99999999999.999"
                    value={editingQuantity}
                    disabled={busy}
                    onChange={(event) =>
                      setEditingQuantity(event.target.value)
                    }
                    className={`${inputClass} max-w-28`}
                  />

                  <button
                    type="button"
                    onClick={() => handleUpdate(item)}
                    disabled={busy}
                    className="rounded-lg bg-blue-600 p-2 text-white disabled:opacity-50"
                  >
                    {updateMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingItemId(null);
                      setEditingQuantity("");
                    }}
                    disabled={busy}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm dark:border-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    Qty: {item.quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingItemId(item.id);
                      setEditingQuantity(String(item.quantity));
                      setErrorMessage("");
                    }}
                    disabled={busy}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 dark:border-gray-700 dark:text-gray-300"
                  >
                    Edit qty
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRemove(item)}
                    disabled={busy}
                    className="rounded-lg border border-red-200 p-2 text-red-600 disabled:opacity-50 dark:border-red-900"
                  >
                    {removeMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ERROR */}

      {errorMessage && (
        <p className="text-sm text-red-600 dark:text-red-400">
          {errorMessage}
        </p>
      )}
    </div>
  );
}