const parseScaled = (value, scale, field = "decimal") => {
  const text = String(value);
  if (!/^\d+(?:\.\d+)?$/.test(text)) {
    throw new Error(`Invalid ${field}.`);
  }
  const [whole, fraction = ""] = text.split(".");
  if (fraction.length > scale) {
    throw new Error(`${field} exceeds ${scale} decimal places.`);
  }
  return BigInt(whole) * 10n ** BigInt(scale) +
    BigInt(fraction.padEnd(scale, "0") || "0");
};

const formatScaled = (value, scale) => {
  const factor = 10n ** BigInt(scale);
  return `${value / factor}.${String(value % factor).padStart(scale, "0")}`;
};

export const calculateProportionalAmount = (
  totalAmount,
  returnedQuantity,
  originalQuantity,
  scale
) => {
  const total = parseScaled(totalAmount, scale, "total amount");
  const returned = parseScaled(returnedQuantity, 3, "returned quantity");
  const original = parseScaled(originalQuantity, 3, "original quantity");

  if (original <= 0n || returned < 0n || returned > original) {
    throw new Error("Returned quantity must be within the original allocation.");
  }

  const numerator = total * returned;
  const quotient = numerator / original;
  const remainder = numerator % original;
  const rounded = remainder * 2n >= original ? quotient + 1n : quotient;

  return formatScaled(rounded, scale);
};

export const addBaseQuantity = (first, second) => {
  return formatScaled(
    parseScaled(first, 3, "current quantity") +
      parseScaled(second, 3, "returned quantity"),
    3
  );
};

export const decimalToUnits = parseScaled;
export const unitsToDecimal = formatScaled;
