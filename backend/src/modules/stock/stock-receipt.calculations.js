
import AppError from "../../utils/appError.js";

// --------------------------------------------------
// DECIMAL CONVERSION
// --------------------------------------------------

// Convert a decimal string into an integer at a fixed scale.
// Example: "12.345" with scale 3 becomes 12345n.
export const toScaledInteger = (value, scale) => {
  const stringValue = String(value).trim();

  if (!Number.isInteger(scale) || scale < 0) {
    throw new AppError("Invalid decimal scale.", 400);
  }

  if (!/^\d+(?:\.\d+)?$/.test(stringValue)) {
    throw new AppError("Invalid decimal value.", 400);
  }

  const [whole, fraction = ""] = stringValue.split(".");

  if (fraction.length > scale) {
    throw new AppError(
      "Decimal value has more precision than supported.",
      400
    );
  }

  const normalizedFraction = fraction.padEnd(scale, "0");

  return (
    BigInt(whole) * 10n ** BigInt(scale) +
    BigInt(normalizedFraction || "0")
  );
};

// Convert a scaled integer back into a decimal string.
export const fromScaledInteger = (value, scale) => {
  if (typeof value !== "bigint") {
    throw new AppError("Scaled value must be a BigInt.", 400);
  }

  if (!Number.isInteger(scale) || scale < 0) {
    throw new AppError("Invalid decimal scale.", 400);
  }

  const divisor = 10n ** BigInt(scale);
  const whole = value / divisor;
  const fraction = (value % divisor)
    .toString()
    .padStart(scale, "0");

  return `${whole}.${fraction}`;
};

// --------------------------------------------------
// DECIMAL MULTIPLICATION
// --------------------------------------------------

export const multiplyDecimals = (
  firstValue,
  firstScale,
  secondValue,
  secondScale,
  resultScale
) => {
  const first = toScaledInteger(firstValue, firstScale);
  const second = toScaledInteger(secondValue, secondScale);

  const product = first * second;
  const sourceScale = firstScale + secondScale;

  let result;

  if (sourceScale > resultScale) {
    const divisor = 10n ** BigInt(sourceScale - resultScale);

    // Round half up.
    result = (product + divisor / 2n) / divisor;
  } else {
    result =
      product * 10n ** BigInt(resultScale - sourceScale);
  }

  return fromScaledInteger(result, resultScale);
};

// --------------------------------------------------
// DECIMAL DIVISION
// --------------------------------------------------

export const divideDecimals = (
  numeratorValue,
  numeratorScale,
  denominatorValue,
  denominatorScale,
  resultScale
) => {
  const numerator = toScaledInteger(
    numeratorValue,
    numeratorScale
  );

  const denominator = toScaledInteger(
    denominatorValue,
    denominatorScale
  );

  if (denominator <= 0n) {
    throw new AppError(
      "The divisor must be greater than zero.",
      400
    );
  }

  const exponent =
    denominatorScale + resultScale - numeratorScale;

  let scaledNumerator = numerator;
  let scaledDenominator = denominator;

  if (exponent >= 0) {
    scaledNumerator *= 10n ** BigInt(exponent);
  } else {
    scaledDenominator *= 10n ** BigInt(-exponent);
  }

  // Round half up.
  const result =
    (scaledNumerator + scaledDenominator / 2n) /
    scaledDenominator;

  return fromScaledInteger(result, resultScale);
};

// --------------------------------------------------
// DECIMAL COLUMN VALIDATION
// --------------------------------------------------

export const validateDecimalIntegerDigits = (
  value,
  maxIntegerDigits,
  fieldName
) => {
  const integerPart = String(value).split(".")[0];
  const normalized = integerPart.replace(/^0+(?=\d)/, "");

  if (normalized.length > maxIntegerDigits) {
    throw new AppError(
      `${fieldName} exceeds the maximum supported quantity or price.`,
      400
    );
  }
};
