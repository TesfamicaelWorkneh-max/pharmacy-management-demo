
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

// --------------------------------------------------
// CONFIGURATION
// --------------------------------------------------

const MAX_PDF_PAGES = 100;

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

const normalizeMetadataText = (value) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

const normalizeLabel = (value) =>
  normalizeMetadataText(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[_\-./\\#]+/g, " ")
    .replace(/[()[\]{}:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// --------------------------------------------------
// INLINE METADATA EXTRACTION
// --------------------------------------------------

const extractInlineMetadataValue = (line, labels) => {
  const text = normalizeMetadataText(line);

  if (!text) return "";

  for (const label of labels) {
    const normalizedLabel = normalizeLabel(label);

    const escapedLabel = normalizedLabel.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const pattern = new RegExp(
      `(?:^|\\b)${escapedLabel}\\s*(?::|=|#|\\s-\\s)\\s*(.+?)\\s*$`,
      "i"
    );

    const match = text.match(pattern);

    if (match?.[1]) {
      const value = normalizeMetadataText(match[1])
        .replace(/^["']|["']$/g, "")
        .replace(/[|,;]+$/, "")
        .trim();

      if (value) return value;
    }
  }

  return "";
};

// --------------------------------------------------
// DOCUMENT METADATA EXTRACTION
// --------------------------------------------------

const extractDocumentMetadata = (fullText) => {
  const metadata = {
    supplierName: "",
    supplierInvoiceNumber: "",
  };

  const lines = String(fullText || "")
    .split(/\r?\n/)
    .map(normalizeMetadataText)
    .filter(Boolean);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];

    for (const [field, labels] of Object.entries(DOCUMENT_LABELS)) {
      if (metadata[field]) continue;

      const value = extractInlineMetadataValue(line, labels);

      if (value) {
        metadata[field] = value;
        continue;
      }

      // Handles documents where the label and value
      // are printed on separate lines.
      const normalizedLine = normalizeLabel(line);

      const isLabelOnly = labels.some(
        (label) =>
          normalizeLabel(label) === normalizedLine
      );

      if (isLabelOnly) {
        const nextLine = lines[index + 1] || "";

        // Do not accidentally use another metadata label
        // as the extracted value.
        const isAnotherLabel = Object.values(
          DOCUMENT_LABELS
        ).some((otherLabels) =>
          otherLabels.some(
            (label) =>
              normalizeLabel(label) === normalizeLabel(nextLine)
          )
        );

        if (nextLine && !isAnotherLabel) {
          metadata[field] = nextLine;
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
// EXTRACT PAGE TEXT
// --------------------------------------------------

const extractPageText = async (pdf, pageNumber) => {
  const page = await pdf.getPage(pageNumber);

  try {
    const content = await page.getTextContent();

    const lines = [];

    let currentLine = "";
    let previousY = null;

    for (const item of content.items) {
      if (!item.str) {
        continue;
      }

      const text = item.str.trim();

      if (!text) {
        continue;
      }

      const y = item.transform?.[5];

      if (
        previousY !== null &&
        y !== undefined &&
        Math.abs(previousY - y) > 3
      ) {
        if (currentLine.trim()) {
          lines.push(currentLine.trim());
        }

        currentLine = "";
      }

      currentLine += `${text} `;

      if (y !== undefined) {
        previousY = y;
      }
    }

    if (currentLine.trim()) {
      lines.push(currentLine.trim());
    }

    return {
      pageNumber,
      lines,
      text: lines.join("\n"),
    };
  } finally {
    page.cleanup();
  }
};

// --------------------------------------------------
// EXTRACT PDF DOCUMENT
// --------------------------------------------------

export const extractPdfDocument = async (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw createImportError("The PDF document is empty.");
  }

  let loadingTask;

  try {
    loadingTask = getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      isEvalSupported: false,
      stopAtErrors: true,
    });

    const pdf = await loadingTask.promise;

    if (!pdf.numPages) {
      throw createImportError(
        "The PDF document contains no pages."
      );
    }

    if (pdf.numPages > MAX_PDF_PAGES) {
      throw createImportError(
        `The PDF contains too many pages. The maximum supported page count is ${MAX_PDF_PAGES}.`
      );
    }

    const pages = [];

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber += 1
    ) {
      const page = await extractPageText(
        pdf,
        pageNumber
      );

      pages.push(page);
    }

    const fullText = pages
      .map((page) => page.text)
      .join("\n\n");

    const meaningfulText = fullText
      .replace(/\s+/g, " ")
      .trim();

    const hasText = meaningfulText.length > 20;

    const metadata = extractDocumentMetadata(fullText);

    const warnings = hasText
      ? [
          "PDF text was extracted. Product table recognition and column mapping still require review.",
        ]
      : [
          "No meaningful selectable text was found. This document may be scanned and requires OCR.",
        ];

    if (!metadata.supplierName && hasText) {
      warnings.push(
        "A supplier name could not be identified automatically. Select the supplier manually."
      );
    }

    if (!metadata.supplierInvoiceNumber && hasText) {
      warnings.push(
        "A supplier invoice number could not be identified automatically. Enter it manually."
      );
    }

    return {
      documentType: "PDF",

      supplierName: metadata.supplierName,
      supplierInvoiceNumber: metadata.supplierInvoiceNumber,
      metadata,

      pageCount: pdf.numPages,
      pages,
      fullText,
      requiresOcr: !hasText,

      warnings,
    };
  } catch (error) {
    if (error.isOperational) {
      throw error;
    }

    throw createImportError(
      "The PDF could not be read. Please upload a valid PDF document."
    );
  } finally {
    if (loadingTask) {
      try {
        await loadingTask.destroy();
      } catch {
        // Ignore cleanup errors.
      }
    }
  }
};
