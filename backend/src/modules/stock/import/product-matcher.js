
import { prisma } from "../../../config/database.js";

// --------------------------------------------------
// NORMALIZATION
// --------------------------------------------------

const normalizeText = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");

// --------------------------------------------------
// PRODUCT SELECT
// --------------------------------------------------

const productSelect = {
  id: true,
  name: true,
  sku: true,
  isActive: true,

  units: {
    where: {
      isActive: true,
    },

    select: {
      id: true,
      name: true,
      abbreviation: true,
      barcode: true,
      conversionToBaseUnit: true,
      isBaseUnit: true,
      isSellable: true,
      isPurchasable: true,
      isActive: true,
    },

    orderBy: {
      isBaseUnit: "desc",
    },
  },
};

// --------------------------------------------------
// UNIT NORMALIZATION
// --------------------------------------------------

const normalizeUnit = (unit) => ({
  ...unit,
  conversionToBaseUnit:
    unit.conversionToBaseUnit.toString(),
});

const normalizeUnits = (units) =>
  units.map(normalizeUnit);

// --------------------------------------------------
// PRODUCT NORMALIZATION
// --------------------------------------------------

const normalizeProduct = (product) => ({
  id: product.id,
  name: product.name,
  sku: product.sku,
  isActive: product.isActive,

  units: normalizeUnits(product.units),

  purchasableUnits: normalizeUnits(
    product.units.filter((unit) => unit.isPurchasable)
  ),

  sellableUnits: normalizeUnits(
    product.units.filter((unit) => unit.isSellable)
  ),

  baseUnit: product.units.find(
    (unit) => unit.isBaseUnit
  )
    ? normalizeUnit(
        product.units.find((unit) => unit.isBaseUnit)
      )
    : null,
});

// --------------------------------------------------
// FIND EXACT MATCHES
// --------------------------------------------------

const findExactMatches = (value, products, selector) => {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return [];
  }

  return products.filter((product) =>
    selector(product).some(
      (candidate) =>
        normalizeText(candidate) === normalizedValue
    )
  );
};

// --------------------------------------------------
// EXACT PRODUCT MATCH
// --------------------------------------------------

const findExactMatch = (row, products) => {
  const skuMatches = findExactMatches(
    row.sku,
    products,
    (product) => [product.sku]
  );

  if (skuMatches.length === 1) {
    return {
      product: skuMatches[0],
      matchType: "SKU",
      confidence: "HIGH",
    };
  }

  if (skuMatches.length > 1) {
    return {
      ambiguous: true,
      matchType: "SKU",
      candidates: skuMatches,
    };
  }

  const barcodeMatches = [];

  const normalizedBarcode = normalizeText(row.barcode);

  if (normalizedBarcode) {
    for (const product of products) {
      const matchedUnits = product.units.filter(
        (unit) =>
          normalizeText(unit.barcode) === normalizedBarcode
      );

      for (const matchedUnit of matchedUnits) {
        barcodeMatches.push({
          product,
          matchedUnit,
        });
      }
    }
  }

  if (barcodeMatches.length === 1) {
    return {
      product: barcodeMatches[0].product,
      matchedUnit: barcodeMatches[0].matchedUnit,
      matchType: "BARCODE",
      confidence: "HIGH",
    };
  }

  if (barcodeMatches.length > 1) {
    const candidates = [
      ...new Map(
        barcodeMatches.map((item) => [
          item.product.id,
          item.product,
        ])
      ).values(),
    ];

    return {
      ambiguous: true,
      matchType: "BARCODE",
      candidates,
    };
  }

  const nameMatches = findExactMatches(
    row.productName,
    products,
    (product) => [product.name]
  );

  if (nameMatches.length === 1) {
    return {
      product: nameMatches[0],
      matchType: "EXACT_NAME",
      confidence: "MEDIUM",
    };
  }

  if (nameMatches.length > 1) {
    return {
      ambiguous: true,
      matchType: "EXACT_NAME",
      candidates: nameMatches,
    };
  }

  return null;
};

// --------------------------------------------------
// PURCHASE UNIT MATCHING
// --------------------------------------------------

const findPurchaseUnitMatch = (
  row,
  product,
  barcodeMatchedUnit = null
) => {
  const purchasableUnits = product.units.filter(
    (unit) => unit.isPurchasable
  );

  const extractedUnit = normalizeText(row.unit);

  // A barcode can identify a specific product unit.
  if (barcodeMatchedUnit) {
    if (!barcodeMatchedUnit.isPurchasable) {
      return {
        status: "NOT_PURCHASABLE",
        unit: null,
        candidates: purchasableUnits.map(normalizeUnit),
        message:
          "The barcode identifies a unit that is not configured as purchasable.",
      };
    }

    return {
      status: "MATCHED",
      matchType: "BARCODE",
      unit: normalizeUnit(barcodeMatchedUnit),
      candidates: [],
      message: "Purchase unit identified by barcode. Verify the selection.",
    };
  }

  if (!extractedUnit) {
    return {
      status: "NOT_PROVIDED",
      unit: null,
      candidates: purchasableUnits.map(normalizeUnit),
      message:
        "No purchase unit was provided. Select the correct unit manually.",
    };
  }

  const unitMatches = purchasableUnits.filter((unit) => {
    const unitName = normalizeText(unit.name);
    const abbreviation = normalizeText(unit.abbreviation);

    return (
      extractedUnit === unitName ||
      (abbreviation && extractedUnit === abbreviation)
    );
  });

  if (unitMatches.length === 1) {
    return {
      status: "MATCHED",
      matchType: "EXACT_UNIT",
      unit: normalizeUnit(unitMatches[0]),
      candidates: [],
      message: "Purchase unit matched. Verify the selection.",
    };
  }

  if (unitMatches.length > 1) {
    return {
      status: "AMBIGUOUS",
      unit: null,
      candidates: unitMatches.map(normalizeUnit),
      message:
        "Multiple purchasable units match this value. Select the correct unit.",
    };
  }

  return {
    status: "UNMATCHED",
    unit: null,
    candidates: purchasableUnits.map(normalizeUnit),
    message:
      "No matching purchasable unit was found. Select the correct unit manually.",
  };
};

// --------------------------------------------------
// MATCH IMPORTED ROWS
// --------------------------------------------------

export const matchImportedProducts = async (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) {
    return [];
  }

  const products = await prisma.product.findMany({
    where: {
      isActive: true,
    },

    select: productSelect,

    orderBy: {
      name: "asc",
    },
  });

  return rows.map((row) => {
    const values = row.values ?? row;

    const result = findExactMatch(values, products);

    if (!result) {
      return {
        ...row,

        productMatch: {
          status: "UNMATCHED",
          matchType: null,
          confidence: null,
          product: null,
          candidates: [],
          message: "No exact product match was found.",
        },

        unitMatch: {
          status: "NOT_AVAILABLE",
          unit: null,
          candidates: [],
          message:
            "A purchase unit cannot be identified until a product is selected.",
        },
      };
    }

    if (result.ambiguous) {
      return {
        ...row,

        productMatch: {
          status: "AMBIGUOUS",
          matchType: result.matchType,
          confidence: null,
          product: null,
          candidates: result.candidates.map(normalizeProduct),
          message:
            "Multiple products match this information. Select the correct product manually.",
        },

        unitMatch: {
          status: "NOT_AVAILABLE",
          unit: null,
          candidates: [],
          message:
            "Select the correct product before matching its purchase unit.",
        },
      };
    }

    const product = result.product;

    const unitMatch = findPurchaseUnitMatch(
      values,
      product,
      result.matchedUnit ?? null
    );

    return {
      ...row,

      productMatch: {
        status: "MATCHED",
        matchType: result.matchType,
        confidence: result.confidence,
        product: normalizeProduct(product),
        candidates: [],
        message:
          result.matchType === "EXACT_NAME"
            ? "Product name matched. Verify the selection."
            : "Product matched. Verify the selection.",
      },

      unitMatch,
    };
  });
};
