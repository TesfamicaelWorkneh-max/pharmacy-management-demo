
import * as XLSX from "xlsx";

// --------------------------------------------------
// SUPPORTED HEADER ALIASES
// --------------------------------------------------

const HEADER_ALIASES = {
  productName: [
    "product",
    "product name",
    "item",
    "item name",
    "item description",
    "product description",
    "description",
    "medicine",
    "drug",
    "particulars",
  ],

  sku: [
    "sku",
    "product code",
    "item code",
    "sku code",
    "stock code",
    "reference code",
    "ref code",
  ],

  barcode: [
    "barcode",
    "bar code",
    "ean",
    "ean code",
    "upc",
    "gtin",
  ],

  quantity: [
    "quantity",
    "qty",
    "received quantity",
    "received qty",
    "order quantity",
    "ordered quantity",
    "units",
    "count",
  ],

  unit: [
    "unit",
    "uom",
    "purchase unit",
    "measurement",
    "unit of measure",
    "unit name",
    "pack",
    "package",
  ],

  batchNumber: [
    "batch",
    "batch number",
    "batch no",
    "batch #",
    "lot",
    "lot number",
    "lot no",
    "lot #",
  ],

  expiryDate: [
    "expiry",
    "expiry date",
    "expiration",
    "expiration date",
    "exp date",
    "exp",
    "valid until",
    "best before",
  ],

  purchasePrice: [
    "purchase price",
    "unit cost",
    "cost price",
    "buying price",
    "unit price",
    "cost",
    "rate",
    "price",
    "purchase rate",
  ],
};

// --------------------------------------------------
// DOCUMENT METADATA LABELS
// --------------------------------------------------

const DOCUMENT_LABELS = {
  supplierName: [
    "supplier",
    "supplier name",
    "supplier company",
    "supplier company name",
    "vendor",
    "vendor name",
    "vendor company",
    "seller",
    "seller name",
    "distributor",
    "distributor name",
    "company name",
    "billed by",
    "issued by",
    "from",
  ],

  supplierInvoiceNumber: [
    "supplier invoice number",
    "supplier invoice no",
    "supplier invoice #",
    "invoice number",
    "invoice no",
    "invoice #",
    "invoice reference",
    "invoice ref",
    "invoice reference number",
    "reference number",
    "reference no",
    "bill number",
    "bill no",
    "bill #",
    "document number",
    "document no",
  ],
};

// --------------------------------------------------
// ERROR HELPER
// --------------------------------------------------

const createImportError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  error.isOperational = true;

  return error;
};

// --------------------------------------------------
// NORMALIZATION
// --------------------------------------------------

const normalizeHeader = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[_\-./\\#]+/g, " ")
    .replace(/[()[\]{}:]+/g, " ")
    .replace(/\s+/g, " ");

const normalizeCell = (value) => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return [
      value.getUTCFullYear(),
      String(value.getUTCMonth() + 1).padStart(2, "0"),
      String(value.getUTCDate()).padStart(2, "0"),
    ].join("-");
  }

  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || null;
  }

  if (typeof value === "number" && !Number.isFinite(value)) {
    return null;
  }

  return value;
};

const normalizeMetadataValue = (value) => {
  if (value === undefined || value === null) return "";

  return String(value)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["']|["']$/g, "");
};

// --------------------------------------------------
// DOCUMENT METADATA EXTRACTION
// --------------------------------------------------

const extractInlineMetadataValue = (value, labels) => {
  const text = normalizeMetadataValue(value);

  if (!text) return "";

  const normalizedText = normalizeHeader(text);

  for (const label of labels) {
    const normalizedLabel = normalizeHeader(label);

    if (normalizedText === normalizedLabel) {
      continue;
    }

    const escapedLabel = normalizedLabel.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const pattern = new RegExp(
      `^\\s*${escapedLabel}\\s*(?::|=|#|\\s-\\s)\\s*(.+?)\\s*$`,
      "i"
    );

    const match = text.match(pattern);

    if (match?.[1]) {
      return normalizeMetadataValue(match[1]);
    }
  }

  return "";
};

const isMetadataLabel = (value, labels) => {
  const normalized = normalizeHeader(value);

  return labels.some(
    (label) => normalizeHeader(label) === normalized
  );
};

const findDocumentMetadata = (workbook) => {
  const metadata = {
    supplierName: "",
    supplierInvoiceNumber: "",
  };

  const allRows = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];

    const rows = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: null,
      blankrows: false,
      raw: true,
    });

    allRows.push(...rows);
  }

  for (let rowIndex = 0; rowIndex < allRows.length; rowIndex += 1) {
    const row = allRows[rowIndex] || [];

    for (
      let columnIndex = 0;
      columnIndex < row.length;
      columnIndex += 1
    ) {
      const cell = normalizeCell(row[columnIndex]);

      if (cell === null) continue;

      for (const [field, labels] of Object.entries(DOCUMENT_LABELS)) {
        if (metadata[field]) continue;

        // Handles values such as:
        // Supplier: ABC Pharmaceutical
        // Invoice No: INV-001
        const inlineValue = extractInlineMetadataValue(
          cell,
          labels
        );

        if (inlineValue) {
          metadata[field] = inlineValue;
          continue;
        }

        // Handles separate label and value cells:
        // Supplier Name | ABC Pharmaceutical
        // Invoice Number | INV-001
        if (isMetadataLabel(cell, labels)) {
          const rightValue = normalizeMetadataValue(
            row[columnIndex + 1]
          );

          const nextRowValue = normalizeMetadataValue(
            allRows[rowIndex + 1]?.[columnIndex]
          );

          const candidate = rightValue || nextRowValue;

          if (
            candidate &&
            !Object.values(DOCUMENT_LABELS).some((otherLabels) =>
              isMetadataLabel(candidate, otherLabels)
            )
          ) {
            metadata[field] = candidate;
          }
        }
      }
    }

    if (metadata.supplierName && metadata.supplierInvoiceNumber) {
      break;
    }
  }

  return metadata;
};

// --------------------------------------------------
// HEADER MAPPING
// --------------------------------------------------

const findHeaderMapping = (headers) => {
  const normalizedHeaders = headers.map(normalizeHeader);

  const mapping = {};
  const duplicateFields = [];

  for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
    const normalizedAliases = aliases.map(normalizeHeader);

    const matchingIndexes = normalizedHeaders
      .map((header, index) =>
        normalizedAliases.includes(header) ? index : -1
      )
      .filter((index) => index !== -1);

    if (matchingIndexes.length > 1) {
      duplicateFields.push({
        field,
        columns: matchingIndexes.map((index) => headers[index]),
      });
    }

    if (matchingIndexes.length > 0) {
      mapping[field] = matchingIndexes[0];
    }
  }

  return {
    mapping,
    duplicateFields,
  };
};

// --------------------------------------------------
// FIND HEADER ROW
// --------------------------------------------------

const findHeaderRow = (rows) => {
  let best = {
    index: -1,
    mapping: {},
    duplicateFields: [],
    score: 0,
  };

  const scanLimit = Math.min(rows.length, 20);

  for (let index = 0; index < scanLimit; index += 1) {
    const result = findHeaderMapping(rows[index] ?? []);
    const score = Object.keys(result.mapping).length;

    if (score > best.score) {
      best = {
        index,
        mapping: result.mapping,
        duplicateFields: result.duplicateFields,
        score,
      };
    }
  }

  return best;
};

// --------------------------------------------------
// EXTRACT WORKSHEET
// --------------------------------------------------

const extractWorksheet = (worksheet, sheetName) => {
  const rows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: null,
    blankrows: false,
    raw: true,
  });

  const headerResult = findHeaderRow(rows);

  if (headerResult.index === -1 || headerResult.score === 0) {
    return {
      sheetName,
      headersFound: false,
      headerRow: null,
      columns: [],
      mapping: {},
      duplicateFields: [],
      rows: [],
      warnings: [
        "Could not identify a recognizable header row. Manual column mapping is required.",
      ],
    };
  }

  const headers = rows[headerResult.index] ?? [];

  const extractedRows = rows
    .slice(headerResult.index + 1)
    .map((row, index) => {
      const normalized = {};

      for (const [field, columnIndex] of Object.entries(
        headerResult.mapping
      )) {
        normalized[field] = normalizeCell(row[columnIndex]);
      }

      const rawValues = row.map(normalizeCell);

      const hasValues = rawValues.some(
        (value) => value !== null
      );

      if (!hasValues) {
        return null;
      }

      return {
        sourceRow: headerResult.index + index + 2,
        values: normalized,
        rawValues,
        warnings: [],
      };
    })
    .filter(Boolean);

  const warnings = [];

  if (
    !headerResult.mapping.productName &&
    !headerResult.mapping.sku &&
    !headerResult.mapping.barcode
  ) {
    warnings.push(
      "No product name, SKU or barcode column was identified."
    );
  }

  if (!headerResult.mapping.quantity) {
    warnings.push("No quantity column was identified.");
  }

  if (!headerResult.mapping.unit) {
    warnings.push(
      "No purchase unit column was identified. Units must be reviewed manually."
    );
  }

  if (headerResult.duplicateFields.length > 0) {
    warnings.push(
      "Some fields have multiple possible columns. Review the column mapping."
    );
  }

  return {
    sheetName,
    headersFound: true,
    headerRow: headerResult.index + 1,
    columns: headers.map(normalizeCell),
    mapping: Object.fromEntries(
      Object.entries(headerResult.mapping).map(
        ([field, index]) => [field, headers[index]]
      )
    ),
    duplicateFields: headerResult.duplicateFields,
    rows: extractedRows,
    warnings,
  };
};

// --------------------------------------------------
// EXTRACT EXCEL DOCUMENT
// --------------------------------------------------

export const extractExcelDocument = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createImportError("The Excel document is empty.");
  }

  let workbook;

  try {
    workbook = XLSX.read(buffer, {
      type: "buffer",
      cellDates: true,
      cellNF: true,
      raw: true,
    });
  } catch {
    throw createImportError(
      "The Excel document could not be read. Please check that it is a valid workbook."
    );
  }

  if (!workbook.SheetNames?.length) {
    throw createImportError(
      "The Excel workbook contains no worksheets."
    );
  }

  const metadata = findDocumentMetadata(workbook);

  const sheets = workbook.SheetNames.map((sheetName) => {
    const worksheet = workbook.Sheets[sheetName];

    return extractWorksheet(worksheet, sheetName);
  });

  const totalRows = sheets.reduce(
    (total, sheet) => total + sheet.rows.length,
    0
  );

  if (totalRows === 0) {
    throw createImportError(
      "No product rows were found in this Excel workbook."
    );
  }

  return {
    documentType: "EXCEL",

    // Metadata is exposed in both locations for compatibility.
    supplierName: metadata.supplierName,
    supplierInvoiceNumber: metadata.supplierInvoiceNumber,
    metadata,

    sheetCount: sheets.length,
    sheets,

    warnings: sheets.flatMap((sheet) =>
      sheet.warnings.map(
        (warning) => `${sheet.sheetName}: ${warning}`
      )
    ),
  };
};
