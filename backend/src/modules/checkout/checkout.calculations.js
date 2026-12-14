
const QUANTITY_SCALE = 3;
const CONVERSION_SCALE = 6;
const MONEY_SCALE = 2;
const COST_SCALE = 6;

const QUANTITY_FACTOR = 10n ** BigInt(QUANTITY_SCALE);
const CONVERSION_FACTOR = 10n ** BigInt(CONVERSION_SCALE);
const MONEY_FACTOR = 10n ** BigInt(MONEY_SCALE);
const COST_FACTOR = 10n ** BigInt(COST_SCALE);

// --------------------------------------------------
// DECIMAL PARSING
// --------------------------------------------------

const toScaledBigInt = (value, scale, fieldName) => {
  const text = String(value);

  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    throw new Error(`Invalid decimal value for ${fieldName}.`);
  }

  const negative = text.startsWith("-");
  const unsigned = negative ? text.slice(1) : text;

  const [whole, fraction = ""] = unsigned.split(".");

  if (fraction.length > scale) {
    throw new Error(
      `${fieldName} exceeds ${scale} decimal places.`
    );
  }

  const factor = 10n ** BigInt(scale);

  const paddedFraction = fraction.padEnd(scale, "0");

  const result =
    BigInt(whole) * factor +
    BigInt(paddedFraction || "0");

  return negative ? -result : result;
};

const formatScaled = (value, scale) => {
  const negative = value < 0n;
  const absolute = negative ? -value : value;

  const factor = 10n ** BigInt(scale);

  const whole = absolute / factor;
  const fraction = String(absolute % factor).padStart(
    scale,
    "0"
  );

  return `${negative ? "-" : ""}${whole}.${fraction}`;
};

// --------------------------------------------------
// DECIMAL MULTIPLICATION AND DIVISION
// --------------------------------------------------

const divideHalfUp = (numerator, denominator) => {
  if (denominator <= 0n) {
    throw new Error("Division denominator must be positive.");
  }

  const quotient = numerator / denominator;
  const remainder = numerator % denominator;

  return remainder * 2n >= denominator
    ? quotient + 1n
    : quotient;
};

// --------------------------------------------------
// QUANTITY CONVERSION
// --------------------------------------------------

export const convertToBaseQuantity = (
  quantity,
  conversion
) => {
  const quantityScaled = toScaledBigInt(
    quantity,
    QUANTITY_SCALE,
    "quantity"
  );

  const conversionScaled = toScaledBigInt(
    conversion,
    CONVERSION_SCALE,
    "conversion"
  );

  if (quantityScaled <= 0n || conversionScaled <= 0n) {
    throw new Error("Quantity and conversion must be positive.");
  }

  const numerator =
    quantityScaled * conversionScaled;

  const baseQuantityScaled =
    numerator / CONVERSION_FACTOR;

  const remainder =
    numerator % CONVERSION_FACTOR;

  if (remainder !== 0n) {
    throw new Error(
      "Converted base quantity exceeds 3 decimal places."
    );
  }

  if (baseQuantityScaled <= 0n) {
    throw new Error("Converted base quantity must be positive.");
  }

  return formatScaled(
    baseQuantityScaled,
    QUANTITY_SCALE
  );
};

// --------------------------------------------------
// ALLOCATION AMOUNT
// --------------------------------------------------


export const calculateAllocationAmount = ({
  allocatedBaseQuantity,
  unitConversion,
  sellingPricePerSaleUnit,
}) => {
  const baseQuantity = toScaledBigInt(
    allocatedBaseQuantity,
    QUANTITY_SCALE,
    "allocatedBaseQuantity"
  );

  const conversion = toScaledBigInt(
    unitConversion,
    CONVERSION_SCALE,
    "unitConversion"
  );

  const price = toScaledBigInt(
    sellingPricePerSaleUnit,
    MONEY_SCALE,
    "sellingPricePerSaleUnit"
  );

  if (
    baseQuantity <= 0n ||
    conversion <= 0n ||
    price < 0n
  ) {
    throw new Error("Invalid allocation financial values.");
  }

  // Sale amount =
  // (base quantity / unit conversion) * selling price
  //
  // Quantity scale = 10^3
  // Conversion scale = 10^6
  // Price scale = 10^2
  //
  // Correct scaling:
  // (baseQuantity * price * 10^6) / conversion

  const numerator =
    baseQuantity * price * CONVERSION_FACTOR;

  const amountScaled = divideHalfUp(
    numerator,
    conversion * QUANTITY_FACTOR
  );

  return formatScaled(
    amountScaled,
    MONEY_SCALE
  );
};

// --------------------------------------------------
// ALLOCATION COST
// --------------------------------------------------

export const calculateAllocationCost = ({
  allocatedBaseQuantity,
  unitCostPerBaseUnit,
}) => {
  const quantity = toScaledBigInt(
    allocatedBaseQuantity,
    QUANTITY_SCALE,
    "allocatedBaseQuantity"
  );

  const unitCost = toScaledBigInt(
    unitCostPerBaseUnit,
    COST_SCALE,
    "unitCostPerBaseUnit"
  );

  if (quantity <= 0n || unitCost < 0n) {
    throw new Error("Invalid allocation cost values.");
  }

  const costScaled = divideHalfUp(
    quantity * unitCost,
    QUANTITY_FACTOR
  );

  return formatScaled(
    costScaled,
    COST_SCALE
  );
};

// --------------------------------------------------
// DECIMAL SUMMATION
// --------------------------------------------------

export const sumMoney = (values) => {
  const total = values.reduce(
    (sum, value) =>
      sum +
      toScaledBigInt(value, MONEY_SCALE, "money"),
    0n
  );

  return formatScaled(total, MONEY_SCALE);
};

export const sumCost = (values) => {
  const total = values.reduce(
    (sum, value) =>
      sum +
      toScaledBigInt(value, COST_SCALE, "cost"),
    0n
  );

  return formatScaled(total, COST_SCALE);
};

// --------------------------------------------------
// INVENTORY QUANTITY SUBTRACTION
// --------------------------------------------------

export const subtractBaseQuantity = (
  currentQuantity,
  allocatedQuantity
) => {
  const current = toScaledBigInt(
    currentQuantity,
    QUANTITY_SCALE,
    "currentQuantity"
  );

  const allocated = toScaledBigInt(
    allocatedQuantity,
    QUANTITY_SCALE,
    "allocatedQuantity"
  );

  if (allocated <= 0n || allocated > current) {
    throw new Error("Invalid inventory allocation.");
  }

  return formatScaled(
    current - allocated,
    QUANTITY_SCALE
  );
};

// --------------------------------------------------
// COMPARISON
// --------------------------------------------------

export const compareDecimal = (
  first,
  second,
  scale,
  fieldName = "decimal"
) => {
  const a = toScaledBigInt(first, scale, fieldName);
  const b = toScaledBigInt(second, scale, fieldName);

  if (a < b) return -1;
  if (a > b) return 1;

  return 0;
};

// --------------------------------------------------
// PUBLIC PRECISION HELPERS
// --------------------------------------------------

export const decimalToScaledString = (
  value,
  scale,
  fieldName = "decimal"
) => {
  return formatScaled(
    toScaledBigInt(value, scale, fieldName),
    scale
  );
};

export const precision = {
  quantity: QUANTITY_SCALE,
  conversion: CONVERSION_SCALE,
  money: MONEY_SCALE,
  cost: COST_SCALE,
};
