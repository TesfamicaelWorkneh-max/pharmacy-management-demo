
const toNumber = (value) => {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
};

const roundMoney = (value) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export const calculateReceiptItemTotal = (item = {}) => {
  const quantity = toNumber(item.receivedQuantity);
  const purchasePrice = toNumber(
    item.purchasePricePerPurchaseUnit
  );

  return roundMoney(quantity * purchasePrice);
};

export const calculateProductPurchaseTotal = (items = []) => {
  return roundMoney(
    items.reduce(
      (total, item) => total + calculateReceiptItemTotal(item),
      0
    )
  );
};

export const calculateReceiptTotals = ({
  items = [],
  vatAmount = 0,
  transportationCost = 0,
  otherCharges = 0,
  discountAmount = 0,
} = {}) => {
  const productPurchaseTotal =
    calculateProductPurchaseTotal(items);

  const vat = toNumber(vatAmount);
  const transportation = toNumber(transportationCost);
  const other = toNumber(otherCharges);
  const discount = toNumber(discountAmount);

  const invoiceTotal = roundMoney(
    productPurchaseTotal +
      vat +
      transportation +
      other -
      discount
  );

  return {
    productPurchaseTotal,
    vatAmount: roundMoney(vat),
    transportationCost: roundMoney(transportation),
    otherCharges: roundMoney(other),
    discountAmount: roundMoney(discount),
    invoiceTotal,
  };
};

export const formatPreviewAmount = (value) =>
  new Intl.NumberFormat("en-ET", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(toNumber(value));
