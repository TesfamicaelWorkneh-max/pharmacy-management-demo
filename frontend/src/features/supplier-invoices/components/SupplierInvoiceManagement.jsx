// "use client";

// import { useMemo, useState } from "react";
// import DatePicker from "react-datepicker";
// import "react-datepicker/dist/react-datepicker.css";

// import {
//   Plus,
//   Search,
//   RefreshCw,
//   Eye,
//   FileText,
//   X,
//   Package,
//   Wallet,
//   CheckCircle2,
//   AlertCircle,
//   Ban,
//   Paperclip,
//   Trash2,
//   CreditCard,
//   ChevronLeft,
//   ChevronRight,
//   Loader2,
//   Pencil,
//   Receipt,
//   CalendarDays,
//   Hash,
//   Boxes,
// } from "lucide-react";

// import Select from "@/components/ui/Select";

// // ==================================================
// // SELECT OPTIONS
// // ==================================================

// const STATUS_OPTIONS = [
//   { value: "", label: "All statuses" },
//   { value: "OPEN", label: "Open" },
//   { value: "FINALIZED", label: "Finalized" },
//   { value: "VOIDED", label: "Voided" },
// ];

// const PAYMENT_METHOD_OPTIONS = [
//   { value: "CASH", label: "Cash" },
//   { value: "CBE", label: "CBE" },
//   { value: "TELEBIRR", label: "Telebirr" },
//   { value: "BANK_TRANSFER", label: "Bank transfer" },
// ];

// // ==================================================
// // HELPERS
// // ==================================================

// const formatMoney = (value) => {
//   const amount = Number(value ?? 0);

//   return `${amount.toLocaleString("en-US", {
//     minimumFractionDigits: 2,
//     maximumFractionDigits: 2,
//   })} ETB`;
// };

// const formatDate = (value) => {
//   if (!value) return "—";

//   const date = new Date(value);

//   if (Number.isNaN(date.getTime())) return "—";

//   return date.toLocaleDateString("en-GB", {
//     day: "2-digit",
//     month: "short",
//     year: "numeric",
//   });
// };

// const formatQuantity = (value) =>
//   Number(value ?? 0).toLocaleString("en-US", {
//     maximumFractionDigits: 3,
//   });

// // Keep datetime-local values in the user's local timezone.
// const formatLocalDateTime = (date) => {
//   if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
//     return "";
//   }

//   const year = date.getFullYear();
//   const month = String(date.getMonth() + 1).padStart(2, "0");
//   const day = String(date.getDate()).padStart(2, "0");
//   const hours = String(date.getHours()).padStart(2, "0");
//   const minutes = String(date.getMinutes()).padStart(2, "0");

//   return `${year}-${month}-${day}T${hours}:${minutes}`;
// };

// const getInvoiceReceipts = (invoice) => {
//   if (!Array.isArray(invoice?.receipts)) return [];

//   return invoice.receipts.map((item) => item.receipt ?? item);
// };

// const getPaidAmount = (invoice, paymentSummary) =>
//   Number(
//     paymentSummary?.paidAmount ??
//       invoice?.paidAmount ??
//       invoice?.totalPaid ??
//       0
//   );

// const getOutstanding = (invoice, paymentSummary) => {
//   const explicit =
//     paymentSummary?.outstandingBalance ??
//     paymentSummary?.outstandingAmount ??
//     invoice?.outstandingBalance ??
//     invoice?.outstandingAmount;

//   if (explicit !== undefined && explicit !== null) {
//     return Number(explicit);
//   }

//   return Math.max(
//     0,
//     Number(invoice?.invoiceTotal ?? 0) -
//       getPaidAmount(invoice, paymentSummary)
//   );
// };

// const getPaymentStatus = (invoice, paymentSummary) => {
//   const status =
//     paymentSummary?.paymentStatus ??
//     paymentSummary?.status ??
//     invoice?.paymentStatus;

//   if (status) return status;

//   const total = Number(invoice?.invoiceTotal ?? 0);
//   const paid = getPaidAmount(invoice, paymentSummary);

//   if (paid <= 0) return "UNPAID";
//   if (paid >= total) return "PAID";

//   return "PARTIALLY_PAID";
// };

// const getErrorMessage = (error) =>
//   error?.message || "Something went wrong. Please try again.";

// const getSupplierOptions = (suppliers, activeOnly = false) =>
//   suppliers
//     .filter((supplier) =>
//       activeOnly ? supplier.isActive !== false : true
//     )
//     .map((supplier) => ({
//       value: supplier.id,
//       label: supplier.name,
//     }));

// const getSelectedOption = (options, value) =>
//   options.find((option) => option.value === value) ?? null;

// // ==================================================
// // CONSOLIDATED PRODUCT HELPER
// // ==================================================

// const buildConsolidatedProducts = (receipts, receiptDetails) => {
//   const products = new Map();

//   receipts.forEach((receipt) => {
//     const detail = receiptDetails[receipt.id];

//     if (!detail || !Array.isArray(detail.items)) return;

//     detail.items.forEach((item) => {
//       const product = item.productBatch?.product ?? null;

//       const productId = item.productId;
//       const productName = product?.name ?? "Unknown product";

//       const key = productId || productName;

//       const receivedQuantity = Number(item.receivedQuantity ?? 0);
//       const conversion = Number(item.purchaseUnitConversion ?? 1);
//       const purchasePrice = Number(
//         item.purchasePricePerPurchaseUnit ?? 0
//       );

//       const baseQuantity = receivedQuantity * conversion;
//       const lineTotal = receivedQuantity * purchasePrice;

//       if (!products.has(key)) {
//         products.set(key, {
//           productId: key,
//           name: productName,
//           sku: product?.sku ?? "—",
//           totalBaseQuantity: 0,
//           totalPurchaseCost: 0,
//           batches: [],
//         });
//       }

//       const existing = products.get(key);

//       existing.totalBaseQuantity += baseQuantity;
//       existing.totalPurchaseCost += lineTotal;

//       existing.batches.push({
//         id: item.id,
//         receiptNumber: receipt.receiptNumber,
//         batchNumber: item.batchNumber ?? "—",
//         receivedQuantity,
//         purchaseUnit: item.purchaseUnit?.name ?? "—",
//         purchaseUnitAbbreviation:
//           item.purchaseUnit?.abbreviation ?? "",
//         conversion,
//         baseQuantity,
//         purchasePrice,
//         lineTotal,
//         expiryDate: item.expiryDate,
//       });
//     });
//   });

//   return Array.from(products.values()).map((product) => ({
//     ...product,
//     averageBaseUnitCost:
//       product.totalBaseQuantity > 0
//         ? product.totalPurchaseCost / product.totalBaseQuantity
//         : 0,
//   }));
// };

// // ==================================================
// // STYLES
// // ==================================================

// const inputClass =
//   "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

// const labelClass =
//   "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

// const buttonPrimary =
//   "inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50";

// const buttonSecondary =
//   "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800";

// const modalOverlay =
//   "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:p-6";

// const modalPanel =
//   "max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950";

// const mobileCard =
//   "rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950";

// const mobileLabel =
//   "text-xs text-gray-500 dark:text-gray-400";

// const mobileValue =
//   "mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white";

// const mobileDivider =
//   "border-t border-gray-100 dark:border-gray-800";

// // ==================================================
// // SMALL COMPONENTS
// // ==================================================

// function StatusBadge({ status }) {
//   const styles = {
//     OPEN: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
//     FINALIZED:
//       "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300",
//     VOIDED:
//       "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
//     PAID:
//       "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300",
//     UNPAID:
//       "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
//     PARTIALLY_PAID:
//       "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300",
//   };

//   return (
//     <span
//       className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
//         styles[status] ||
//         "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
//       }`}
//     >
//       {(status || "UNKNOWN").replaceAll("_", " ")}
//     </span>
//   );
// }

// function ModalHeader({ title, subtitle, onClose }) {
//   return (
//     <div className="sticky top-0 z-10 flex items-start justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-950 sm:px-6">
//       <div>
//         <h2 className="text-lg font-bold text-gray-900 dark:text-white">
//           {title}
//         </h2>

//         {subtitle && (
//           <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
//             {subtitle}
//           </p>
//         )}
//       </div>

//       <button
//         type="button"
//         onClick={onClose}
//         className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-800"
//         aria-label="Close"
//       >
//         <X size={19} />
//       </button>
//     </div>
//   );
// }

// function SummaryCard({ title, value, icon: Icon, description }) {
//   return (
//     <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
//       <div className="flex items-start justify-between gap-3">
//         <div className="min-w-0">
//           <p className="text-sm text-gray-500 dark:text-gray-400">
//             {title}
//           </p>

//           <p className="mt-2 break-words text-xl font-bold text-gray-900 dark:text-white">
//             {value}
//           </p>

//           {description && (
//             <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
//               {description}
//             </p>
//           )}
//         </div>

//         <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-500/10 dark:text-green-400">
//           <Icon size={20} />
//         </div>
//       </div>
//     </div>
//   );
// }

// function MobileInfo({ label, value, icon: Icon }) {
//   return (
//     <div className="min-w-0">
//       <div className="flex items-center gap-1.5">
//         {Icon && <Icon size={13} className="text-gray-400" />}
//         <p className={mobileLabel}>{label}</p>
//       </div>

//       <p className={mobileValue}>{value ?? "—"}</p>
//     </div>
//   );
// }

// // ==================================================
// // CREATE / EDIT INVOICE FORM
// // ==================================================

// function InvoiceForm({
//   suppliers,
//   initialData,
//   isSaving,
//   onClose,
//   onSubmit,
// }) {
//   const [form, setForm] = useState({
//     supplierId: initialData?.supplierId ?? "",
//     supplierInvoiceNumber:
//       initialData?.supplierInvoiceNumber ?? "",
//   });

//   const [formError, setFormError] = useState("");

//   const supplierOptions = useMemo(
//     () => getSupplierOptions(suppliers, true),
//     [suppliers]
//   );

//   const updateField = (field, value) => {
//     setForm((current) => ({
//       ...current,
//       [field]: value,
//     }));
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     setFormError("");

//     if (!initialData && !form.supplierId) {
//       setFormError("Please select a supplier.");
//       return;
//     }

//     const supplierInvoiceNumber =
//       form.supplierInvoiceNumber.trim();

//     if (!supplierInvoiceNumber) {
//       setFormError("Supplier invoice reference is required.");
//       return;
//     }

//     const payload = {
//       supplierInvoiceNumber,
//     };

//     if (!initialData) {
//       payload.supplierId = form.supplierId;
//     }

//     try {
//       await onSubmit(payload);
//       onClose();
//     } catch (error) {
//       setFormError(getErrorMessage(error));
//     }
//   };

//   return (
//     <div className={modalOverlay}>
//       <div className={modalPanel}>
//         <ModalHeader
//           title={
//             initialData
//               ? "Edit Supplier Invoice"
//               : "Create Supplier Invoice"
//           }
//           subtitle={
//             initialData
//               ? "Update the supplier invoice reference."
//               : "Create an invoice using the supplier and their invoice reference."
//           }
//           onClose={onClose}
//         />

//         <form
//           onSubmit={handleSubmit}
//           className="space-y-5 p-5 sm:p-6"
//         >
//           {!initialData ? (
//             <div>
//               <label className={labelClass}>Supplier *</label>

//               <Select
//                 options={supplierOptions}
//                 value={getSelectedOption(
//                   supplierOptions,
//                   form.supplierId
//                 )}
//                 onChange={(option) =>
//                   updateField("supplierId", option?.value ?? "")
//                 }
//                 placeholder="Select supplier"
//                 isDisabled={isSaving}
//                 isClearable
//               />
//             </div>
//           ) : (
//             <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
//               <p className="text-xs text-gray-500 dark:text-gray-400">
//                 Supplier
//               </p>

//               <p className="mt-1 font-semibold text-gray-900 dark:text-white">
//                 {initialData.supplierName ??
//                   initialData.supplier?.name ??
//                   "—"}
//               </p>
//             </div>
//           )}

//           <div>
//             <label className={labelClass}>
//               Supplier invoice reference *
//             </label>

//             <input
//               className={inputClass}
//               value={form.supplierInvoiceNumber}
//               onChange={(event) =>
//                 updateField(
//                   "supplierInvoiceNumber",
//                   event.target.value
//                 )
//               }
//               placeholder="Enter supplier invoice number"
//               maxLength={100}
//               required
//               disabled={isSaving}
//             />

//             <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
//               Enter the reference printed on the supplier's invoice.
//               Use the same reference when adding more deliveries
//               belonging to this invoice.
//             </p>
//           </div>

//           <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-500/10">
//             <div className="flex items-start gap-3">
//               <Receipt
//                 size={19}
//                 className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
//               />

//               <div>
//                 <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">
//                   Invoice totals are calculated automatically
//                 </p>

//                 <p className="mt-1 text-xs leading-5 text-blue-700 dark:text-blue-300">
//                   Product purchase total, VAT, transportation,
//                   other charges, discounts, and invoice total will
//                   be calculated from the posted stock receipts
//                   attached to this invoice.
//                 </p>
//               </div>
//             </div>
//           </div>

//           {formError && (
//             <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
//               {formError}
//             </div>
//           )}

//           <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
//             <button
//               type="button"
//               className={buttonSecondary}
//               onClick={onClose}
//               disabled={isSaving}
//             >
//               Cancel
//             </button>

//             <button
//               type="submit"
//               className={buttonPrimary}
//               disabled={isSaving}
//             >
//               {isSaving && (
//                 <Loader2 size={16} className="animate-spin" />
//               )}

//               {initialData ? "Save changes" : "Create invoice"}
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// // ==================================================
// // ATTACH RECEIPTS DIALOG
// // ==================================================

// function AttachReceiptsDialog({
//   receipts,
//   isAttaching,
//   onAttach,
//   onClose,
// }) {
//   const [selectedReceiptId, setSelectedReceiptId] =
//     useState("");

//   const [formError, setFormError] = useState("");

//   const handleAttach = async () => {
//     if (!selectedReceiptId) {
//       setFormError("Please select a stock receipt.");
//       return;
//     }

//     setFormError("");

//     try {
//       await onAttach(selectedReceiptId);
//       onClose();
//     } catch (error) {
//       setFormError(getErrorMessage(error));
//     }
//   };

//   return (
//     <div className={modalOverlay}>
//       <div className={`${modalPanel} max-w-xl`}>
//         <ModalHeader
//           title="Attach Stock Receipt"
//           subtitle="Choose a posted receipt from this invoice's supplier."
//           onClose={onClose}
//         />

//         <div className="space-y-4 p-5 sm:p-6">
//           {receipts.length === 0 ? (
//             <div className="rounded-xl border border-dashed border-gray-300 px-4 py-10 text-center dark:border-gray-700">
//               <Package
//                 size={32}
//                 className="mx-auto text-gray-400"
//               />

//               <p className="mt-3 font-semibold text-gray-800 dark:text-white">
//                 No available stock receipts
//               </p>

//               <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
//                 There are no unattached, posted receipts for this supplier.
//               </p>
//             </div>
//           ) : (
//             <div className="space-y-2">
//               {receipts.map((receipt) => (
//                 <label
//                   key={receipt.id}
//                   className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
//                     selectedReceiptId === receipt.id
//                       ? "border-green-500 bg-green-50 dark:bg-green-500/10"
//                       : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
//                   }`}
//                 >
//                   <input
//                     type="radio"
//                     name="receipt"
//                     value={receipt.id}
//                     checked={selectedReceiptId === receipt.id}
//                     onChange={() =>
//                       setSelectedReceiptId(receipt.id)
//                     }
//                     className="mt-1 accent-green-600"
//                   />

//                   <div className="min-w-0 flex-1">
//                     <div className="flex flex-wrap items-center justify-between gap-2">
//                       <p className="font-semibold text-gray-900 dark:text-white">
//                         {receipt.receiptNumber}
//                       </p>

//                       <StatusBadge status={receipt.status} />
//                     </div>

//                     <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
//                       Received: {formatDate(receipt.receivedAt)}
//                     </p>

//                     <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
//                       Product purchase total:{" "}
//                       {formatMoney(receipt.productPurchaseTotal)}
//                     </p>
//                   </div>
//                 </label>
//               ))}
//             </div>
//           )}

//           {formError && (
//             <p className="text-sm text-red-600 dark:text-red-400">
//               {formError}
//             </p>
//           )}

//           <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
//             <button
//               type="button"
//               className={buttonSecondary}
//               onClick={onClose}
//               disabled={isAttaching}
//             >
//               Cancel
//             </button>

//             <button
//               type="button"
//               className={buttonPrimary}
//               onClick={handleAttach}
//               disabled={
//                 isAttaching ||
//                 !selectedReceiptId ||
//                 receipts.length === 0
//               }
//             >
//               {isAttaching && (
//                 <Loader2 size={16} className="animate-spin" />
//               )}

//               Attach receipt
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// // ==================================================
// // PAYMENT DIALOG
// // ==================================================

// function PaymentDialog({
//   outstanding,
//   isSaving,
//   onClose,
//   onSubmit,
// }) {
//   const [form, setForm] = useState({
//     amount: "",
//     method: "CASH",
//     referenceNumber: "",
//     notes: "",
//     paidAt: formatLocalDateTime(new Date()),
//   });

//   const [formError, setFormError] = useState("");

//   const selectedPaidAt = form.paidAt
//     ? new Date(form.paidAt)
//     : null;

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     setFormError("");

//     const amount = Number(form.amount);

//     if (!Number.isFinite(amount) || amount <= 0) {
//       setFormError("Enter a valid payment amount.");
//       return;
//     }

//     if (amount > outstanding + 0.000001) {
//       setFormError(
//         `Payment cannot exceed the outstanding balance of ${formatMoney(outstanding)}.`
//       );
//       return;
//     }

//     try {
//       await onSubmit({
//         amount: form.amount,
//         method: form.method,
//         referenceNumber: form.referenceNumber.trim() || null,
//         notes: form.notes.trim() || null,
//         paidAt: form.paidAt
//           ? new Date(form.paidAt).toISOString()
//           : undefined,
//       });

//       onClose();
//     } catch (error) {
//       setFormError(getErrorMessage(error));
//     }
//   };

//   return (
//     <div className={modalOverlay}>
//       <div className={`${modalPanel} max-w-lg`}>
//         <ModalHeader
//           title="Record Supplier Payment"
//           subtitle="Record a payment made to this supplier."
//           onClose={onClose}
//         />

//         <form
//           onSubmit={handleSubmit}
//           className="space-y-4 p-5 sm:p-6"
//         >
//           <div className="rounded-xl bg-green-50 p-4 dark:bg-green-500/10">
//             <p className="text-sm text-green-700 dark:text-green-300">
//               Outstanding balance
//             </p>

//             <p className="mt-1 text-2xl font-bold text-green-800 dark:text-green-200">
//               {formatMoney(outstanding)}
//             </p>
//           </div>

//           <div>
//             <label className={labelClass}>
//               Payment amount (ETB) *
//             </label>

//             <input
//               type="number"
//               min="0.01"
//               max={outstanding}
//               step="0.01"
//               required
//               className={inputClass}
//               value={form.amount}
//               onChange={(event) =>
//                 setForm((current) => ({
//                   ...current,
//                   amount: event.target.value,
//                 }))
//               }
//               placeholder="Enter amount"
//             />
//           </div>

//           <div>
//             <label className={labelClass}>
//               Payment method *
//             </label>

//             <Select
//               options={PAYMENT_METHOD_OPTIONS}
//               value={getSelectedOption(
//                 PAYMENT_METHOD_OPTIONS,
//                 form.method
//               )}
//               onChange={(option) =>
//                 setForm((current) => ({
//                   ...current,
//                   method: option?.value ?? "CASH",
//                 }))
//               }
//               placeholder="Select payment method"
//               isDisabled={isSaving}
//               isClearable={false}
//             />
//           </div>

//           <div>
//             <label className={labelClass}>
//               Reference number
//             </label>

//             <input
//               className={inputClass}
//               maxLength={100}
//               value={form.referenceNumber}
//               onChange={(event) =>
//                 setForm((current) => ({
//                   ...current,
//                   referenceNumber: event.target.value,
//                 }))
//               }
//               placeholder="Transaction reference (optional)"
//               disabled={isSaving}
//             />
//           </div>

//           {/* DATE AND TIME PICKER */}

//           <div>
//             <label className={labelClass}>
//               Payment date and time
//             </label>

//             <DatePicker
//               selected={
//                 selectedPaidAt &&
//                 !Number.isNaN(selectedPaidAt.getTime())
//                   ? selectedPaidAt
//                   : null
//               }
//               onChange={(date) =>
//                 setForm((current) => ({
//                   ...current,
//                   paidAt: date
//                     ? formatLocalDateTime(date)
//                     : "",
//                 }))
//               }
//               showTimeSelect
//               timeIntervals={15}
//               timeCaption="Time"
//               dateFormat="dd/MM/yyyy h:mm aa"
//               placeholderText="Select payment date and time"
//               className={`${inputClass} cursor-pointer`}
//               wrapperClassName="w-full"
//               popperClassName="z-[70]"
//               calendarClassName="supplier-payment-datepicker"
//               isClearable
//               disabled={isSaving}
//               showPopperArrow={false}
//               popperPlacement="bottom-start"
//               autoComplete="off"
//             />

//             <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
//               Select the date and time when the payment was made.
//             </p>
//           </div>

//           <div>
//             <label className={labelClass}>Notes</label>

//             <textarea
//               rows={2}
//               maxLength={500}
//               className={inputClass}
//               value={form.notes}
//               onChange={(event) =>
//                 setForm((current) => ({
//                   ...current,
//                   notes: event.target.value,
//                 }))
//               }
//               placeholder="Optional payment notes..."
//               disabled={isSaving}
//             />
//           </div>

//           {formError && (
//             <p className="text-sm text-red-600 dark:text-red-400">
//               {formError}
//             </p>
//           )}

//           <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
//             <button
//               type="button"
//               className={buttonSecondary}
//               onClick={onClose}
//               disabled={isSaving}
//             >
//               Cancel
//             </button>

//             <button
//               type="submit"
//               className={buttonPrimary}
//               disabled={isSaving || outstanding <= 0}
//             >
//               {isSaving && (
//                 <Loader2 size={16} className="animate-spin" />
//               )}

//               Record payment
//             </button>
//           </div>
//         </form>
//       </div>
//     </div>
//   );
// }

// // ==================================================
// // CONFIRMATION DIALOG
// // ==================================================

// function ConfirmationDialog({
//   title,
//   description,
//   confirmLabel,
//   isSaving,
//   danger = false,
//   onConfirm,
//   onClose,
// }) {
//   const [reason, setReason] = useState("");
//   const [error, setError] = useState("");

//   const handleConfirm = async () => {
//     if (danger && reason.trim().length < 3) {
//       setError(
//         "Please provide a reason of at least 3 characters."
//       );
//       return;
//     }

//     setError("");

//     try {
//       await onConfirm(danger ? reason.trim() : undefined);
//       onClose();
//     } catch (err) {
//       setError(getErrorMessage(err));
//     }
//   };

//   return (
//     <div className={modalOverlay}>
//       <div className={`${modalPanel} max-w-md`}>
//         <ModalHeader title={title} onClose={onClose} />

//         <div className="space-y-4 p-5 sm:p-6">
//           <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">
//             {description}
//           </p>

//           {danger && (
//             <div>
//               <label className={labelClass}>
//                 Reason for voiding *
//               </label>

//               <textarea
//                 className={inputClass}
//                 rows={3}
//                 maxLength={500}
//                 value={reason}
//                 onChange={(event) => setReason(event.target.value)}
//                 placeholder="Explain why this invoice is being voided..."
//               />
//             </div>
//           )}

//           {error && (
//             <p className="text-sm text-red-600 dark:text-red-400">
//               {error}
//             </p>
//           )}

//           <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
//             <button
//               type="button"
//               className={buttonSecondary}
//               onClick={onClose}
//               disabled={isSaving}
//             >
//               Cancel
//             </button>

//             <button
//               type="button"
//               onClick={handleConfirm}
//               disabled={isSaving}
//               className={
//                 danger
//                   ? "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
//                   : buttonPrimary
//               }
//             >
//               {isSaving && (
//                 <Loader2 size={16} className="animate-spin" />
//               )}

//               {confirmLabel}
//             </button>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// // ==================================================
// // CONSOLIDATED PRODUCT TABLE + MOBILE CARDS
// // ==================================================

// function ConsolidatedProducts({ products }) {
//   const combinedTotal = products.reduce(
//     (total, product) => total + product.totalPurchaseCost,
//     0
//   );

//   return (
//     <section>
//       <div className="mb-3">
//         <h3 className="font-bold text-gray-900 dark:text-white">
//           Consolidated product summary
//         </h3>

//         <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
//           Products combined across all attached stock receipts.
//         </p>
//       </div>

//       {/* MOBILE CARDS */}

//       <div className="space-y-3 md:hidden">
//         {products.map((product) => (
//           <div key={product.productId} className={mobileCard}>
//             <div className="flex items-start justify-between gap-3">
//               <div className="min-w-0">
//                 <p className="font-semibold text-gray-900 dark:text-white">
//                   {product.name}
//                 </p>

//                 <p className="mt-1 text-xs text-gray-500">
//                   SKU: {product.sku}
//                 </p>
//               </div>

//               <Package
//                 size={18}
//                 className="shrink-0 text-gray-400"
//               />
//             </div>

//             <div className="mt-4 grid grid-cols-2 gap-4">
//               <MobileInfo
//                 label="Base quantity"
//                 value={formatQuantity(product.totalBaseQuantity)}
//               />

//               <MobileInfo
//                 label="Average base cost"
//                 value={formatMoney(product.averageBaseUnitCost)}
//               />
//             </div>

//             <div className={`${mobileDivider} mt-4 pt-3`}>
//               <p className={mobileLabel}>Purchase total</p>

//               <p className="mt-1 text-base font-bold text-green-700 dark:text-green-400">
//                 {formatMoney(product.totalPurchaseCost)}
//               </p>
//             </div>

//             <BatchBreakdown product={product} />
//           </div>
//         ))}

//         <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
//           <p className={mobileLabel}>
//             Combined product purchase total
//           </p>

//           <p className="mt-1 text-lg font-bold text-green-700 dark:text-green-400">
//             {formatMoney(combinedTotal)}
//           </p>
//         </div>
//       </div>

//       {/* DESKTOP TABLE */}

//       <div className="hidden overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 md:block">
//         <table className="w-full min-w-[850px] text-left text-sm">
//           <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900">
//             <tr>
//               <th className="px-4 py-3">Product</th>
//               <th className="px-4 py-3">SKU</th>
//               <th className="px-4 py-3 text-right">Base quantity</th>
//               <th className="px-4 py-3 text-right">Average base cost</th>
//               <th className="px-4 py-3 text-right">Purchase total</th>
//             </tr>
//           </thead>

//           <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
//             {products.map((product) => (
//               <tr key={product.productId}>
//                 <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
//                   {product.name}
//                 </td>

//                 <td className="px-4 py-3 text-gray-500">
//                   {product.sku}
//                 </td>

//                 <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
//                   {formatQuantity(product.totalBaseQuantity)}
//                 </td>

//                 <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
//                   {formatMoney(product.averageBaseUnitCost)}
//                 </td>

//                 <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
//                   {formatMoney(product.totalPurchaseCost)}
//                 </td>
//               </tr>
//             ))}
//           </tbody>

//           <tfoot className="bg-gray-50 dark:bg-gray-900">
//             <tr>
//               <td
//                 colSpan={4}
//                 className="px-4 py-3 text-right font-bold text-gray-900 dark:text-white"
//               >
//                 Combined product purchase total
//               </td>

//               <td className="px-4 py-3 text-right font-bold text-green-700 dark:text-green-400">
//                 {formatMoney(combinedTotal)}
//               </td>
//             </tr>
//           </tfoot>
//         </table>

//         <div className="border-t border-gray-200 p-4 dark:border-gray-800">
//           <h4 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
//             Batch and receipt breakdown
//           </h4>

//           <div className="space-y-3">
//             {products.map((product) => (
//               <details
//                 key={product.productId}
//                 className="rounded-xl border border-gray-200 dark:border-gray-800"
//               >
//                 <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
//                   {product.name}

//                   <span className="ml-2 text-xs font-normal text-gray-500">
//                     {product.batches.length} batch line(s)
//                   </span>
//                 </summary>

//                 <div className="overflow-x-auto border-t border-gray-100 dark:border-gray-800">
//                   <table className="w-full min-w-[750px] text-left text-xs">
//                     <thead className="bg-gray-50 text-gray-500 dark:bg-gray-900">
//                       <tr>
//                         <th className="px-3 py-2">Receipt</th>
//                         <th className="px-3 py-2">Batch</th>
//                         <th className="px-3 py-2">Purchased quantity</th>
//                         <th className="px-3 py-2 text-right">Unit price</th>
//                         <th className="px-3 py-2 text-right">Line total</th>
//                         <th className="px-3 py-2">Expiry</th>
//                       </tr>
//                     </thead>

//                     <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
//                       {product.batches.map((batch) => (
//                         <tr key={batch.id}>
//                           <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
//                             {batch.receiptNumber}
//                           </td>

//                           <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
//                             {batch.batchNumber}
//                           </td>

//                           <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
//                             {formatQuantity(batch.receivedQuantity)}{" "}
//                             {batch.purchaseUnit}
//                           </td>

//                           <td className="px-3 py-2 text-right text-gray-600 dark:text-gray-300">
//                             {formatMoney(batch.purchasePrice)}
//                           </td>

//                           <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-white">
//                             {formatMoney(batch.lineTotal)}
//                           </td>

//                           <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
//                             {formatDate(batch.expiryDate)}
//                           </td>
//                         </tr>
//                       ))}
//                     </tbody>
//                   </table>
//                 </div>
//               </details>
//             ))}
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }

// // ==================================================
// // BATCH BREAKDOWN FOR MOBILE PRODUCT CARDS
// // ==================================================

// function BatchBreakdown({ product }) {
//   return (
//     <details className="mt-4 rounded-xl border border-gray-200 dark:border-gray-800">
//       <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
//         Batch and receipt breakdown

//         <span className="ml-2 text-xs font-normal text-gray-500">
//           {product.batches.length} batch line(s)
//         </span>
//       </summary>

//       <div className="space-y-3 border-t border-gray-100 p-3 dark:border-gray-800">
//         {product.batches.map((batch) => (
//           <div
//             key={batch.id}
//             className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900"
//           >
//             <div className="flex items-start justify-between gap-2">
//               <div className="min-w-0">
//                 <p className="text-sm font-semibold text-gray-900 dark:text-white">
//                   {batch.batchNumber}
//                 </p>

//                 <p className="mt-1 text-xs text-gray-500">
//                   Receipt: {batch.receiptNumber}
//                 </p>
//               </div>

//               <Boxes size={16} className="shrink-0 text-gray-400" />
//             </div>

//             <div className="mt-3 grid grid-cols-2 gap-3">
//               <MobileInfo
//                 label="Purchased quantity"
//                 value={`${formatQuantity(batch.receivedQuantity)} ${batch.purchaseUnit}`}
//               />

//               <MobileInfo
//                 label="Unit price"
//                 value={formatMoney(batch.purchasePrice)}
//               />

//               <MobileInfo
//                 label="Expiry"
//                 value={formatDate(batch.expiryDate)}
//               />

//               <MobileInfo
//                 label="Line total"
//                 value={formatMoney(batch.lineTotal)}
//               />
//             </div>
//           </div>
//         ))}
//       </div>
//     </details>
//   );
// }

// // ==================================================
// // INVOICE DETAILS
// // ==================================================

// function InvoiceDetails({
//   invoice,
//   payments,
//   paymentSummary,
//   isLoadingPayments,
//   availableReceipts,
//   isDetaching,
//   isAttaching,
//   isRecordingPayment,
//   isFinalizing,
//   isVoiding,
//   isUpdating,
//   onClose,
//   onAttach,
//   onDetach,
//   onRecordPayment,
//   onFinalize,
//   onVoid,
//   onEdit,
//   onFetchReceipt,
// }) {
//   const [showAttach, setShowAttach] = useState(false);
//   const [showPayment, setShowPayment] = useState(false);
//   const [confirmation, setConfirmation] = useState(null);

//   const [receiptDetails, setReceiptDetails] = useState({});
//   const [loadingReceiptId, setLoadingReceiptId] = useState(null);
//   const [receiptError, setReceiptError] = useState("");

//   const [isLoadingAllReceipts, setIsLoadingAllReceipts] =
//     useState(false);

//   const receipts = getInvoiceReceipts(invoice);

//   const paid = getPaidAmount(invoice, paymentSummary);
//   const outstanding = getOutstanding(invoice, paymentSummary);

//   const paymentStatus = getPaymentStatus(
//     invoice,
//     paymentSummary
//   );

//   const isOpen = invoice.status === "OPEN";
//   const isFinalized = invoice.status === "FINALIZED";
//   const isVoided = invoice.status === "VOIDED";

//   const canPay = isFinalized && !isVoided && outstanding > 0;
//   const canAttach = isOpen;
//   const canEdit = isOpen;
//   const canFinalize = isOpen && receipts.length > 0;

//   const consolidatedProducts = useMemo(
//     () => buildConsolidatedProducts(receipts, receiptDetails),
//     [receipts, receiptDetails]
//   );

//   const loadedReceiptCount = receipts.filter(
//     (receipt) => Boolean(receiptDetails[receipt.id])
//   ).length;

//   const loadReceipt = async (receiptId) => {
//     if (receiptDetails[receiptId]) {
//       setReceiptDetails((current) => {
//         const next = { ...current };
//         delete next[receiptId];
//         return next;
//       });

//       return;
//     }

//     setLoadingReceiptId(receiptId);
//     setReceiptError("");

//     try {
//       const result = await onFetchReceipt(receiptId);

//       const detail =
//         result?.receipt ??
//         result?.data?.receipt ??
//         result?.data ??
//         result;

//       setReceiptDetails((current) => ({
//         ...current,
//         [receiptId]: detail,
//       }));
//     } catch (error) {
//       setReceiptError(getErrorMessage(error));
//     } finally {
//       setLoadingReceiptId(null);
//     }
//   };

//   const loadAllReceiptItems = async () => {
//     if (isLoadingAllReceipts || receipts.length === 0) {
//       return;
//     }

//     setIsLoadingAllReceipts(true);
//     setReceiptError("");

//     const errors = [];

//     try {
//       const results = await Promise.all(
//         receipts.map(async (receipt) => {
//           if (receiptDetails[receipt.id]) return null;

//           try {
//             const result = await onFetchReceipt(receipt.id);

//             const detail =
//               result?.receipt ??
//               result?.data?.receipt ??
//               result?.data ??
//               result;

//             return {
//               receiptId: receipt.id,
//               detail,
//             };
//           } catch (error) {
//             errors.push(
//               `${receipt.receiptNumber}: ${getErrorMessage(error)}`
//             );

//             return null;
//           }
//         })
//       );

//       const loaded = results.filter(Boolean);

//       if (loaded.length > 0) {
//         setReceiptDetails((current) => {
//           const next = { ...current };

//           loaded.forEach(({ receiptId, detail }) => {
//             next[receiptId] = detail;
//           });

//           return next;
//         });
//       }

//       if (errors.length > 0) {
//         setReceiptError(
//           `Some receipts could not be loaded: ${errors.join("; ")}`
//         );
//       }
//     } finally {
//       setIsLoadingAllReceipts(false);
//     }
//   };

//   return (
//     <>
//       <div className={modalOverlay}>
//         <div className={`${modalPanel} max-w-5xl`}>
//           <ModalHeader
//             title="Supplier Invoice Details"
//             subtitle={invoice.invoiceNumber}
//             onClose={onClose}
//           />

//           <div className="space-y-6 p-5 sm:p-6">
//             {/* HEADER DETAILS */}

//             <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
//               <div>
//                 <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
//                   Supplier
//                 </p>

//                 <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
//                   {invoice.supplierName ??
//                     invoice.supplier?.name ??
//                     "Unknown supplier"}
//                 </h3>

//                 <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
//                   Supplier reference:{" "}
//                   {invoice.supplierInvoiceNumber || "Not provided"}
//                 </p>
//               </div>

//               <div className="flex flex-wrap gap-2">
//                 <StatusBadge status={invoice.status} />
//                 <StatusBadge status={paymentStatus} />
//               </div>
//             </div>

//             {/* INVOICE INFORMATION */}

//             <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
//               <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
//                 <p className="text-xs text-gray-500">
//                   Internal invoice number
//                 </p>

//                 <p className="mt-1 font-semibold text-gray-900 dark:text-white">
//                   {invoice.invoiceNumber}
//                 </p>
//               </div>

//               <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
//                 <p className="text-xs text-gray-500">Created</p>

//                 <p className="mt-1 font-semibold text-gray-900 dark:text-white">
//                   {formatDate(invoice.createdAt)}
//                 </p>
//               </div>
//             </div>

//             {/* FINANCIAL SUMMARY */}

//             <section>
//               <div className="mb-3">
//                 <h3 className="font-bold text-gray-900 dark:text-white">
//                   Invoice financial summary
//                 </h3>

//                 <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
//                   Automatically aggregated from all posted stock
//                   receipts attached to this invoice.
//                 </p>
//               </div>

//               <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
//                 {[
//                   ["Product purchase total", invoice.productPurchaseTotal],
//                   ["VAT", invoice.vatAmount],
//                   ["Transportation cost", invoice.transportationCost],
//                   ["Other charges", invoice.otherCharges],
//                   ["Discount", invoice.discountAmount],
//                 ].map(([label, value]) => (
//                   <div
//                     key={label}
//                     className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 text-sm last:border-0 dark:border-gray-800"
//                   >
//                     <span className="text-gray-600 dark:text-gray-400">
//                       {label}
//                     </span>

//                     <span className="font-medium text-gray-900 dark:text-white">
//                       {formatMoney(value)}
//                     </span>
//                   </div>
//                 ))}

//                 <div className="flex items-center justify-between gap-3 bg-gray-50 px-4 py-4 dark:bg-gray-900">
//                   <span className="font-bold text-gray-900 dark:text-white">
//                     Invoice total
//                   </span>

//                   <span className="text-lg font-bold text-green-700 dark:text-green-400">
//                     {formatMoney(invoice.invoiceTotal)}
//                   </span>
//                 </div>
//               </div>

//               <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
//                 <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
//                   <p className="text-xs text-gray-500">Paid amount</p>

//                   <p className="mt-1 font-bold text-green-700 dark:text-green-400">
//                     {formatMoney(paid)}
//                   </p>
//                 </div>

//                 <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
//                   <p className="text-xs text-gray-500">Outstanding</p>

//                   <p className="mt-1 font-bold text-orange-600 dark:text-orange-400">
//                     {formatMoney(outstanding)}
//                   </p>
//                 </div>

//                 <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
//                   <p className="text-xs text-gray-500">Payment count</p>

//                   <p className="mt-1 font-bold text-gray-900 dark:text-white">
//                     {paymentSummary?.paymentCount ??
//                       invoice._count?.payments ??
//                       payments.length}
//                   </p>
//                 </div>
//               </div>
//             </section>

//             {/* ATTACHED RECEIPTS */}

//             <section>
//               <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
//                 <div>
//                   <h3 className="font-bold text-gray-900 dark:text-white">
//                     Attached stock receipts
//                   </h3>

//                   <p className="mt-1 text-xs text-gray-500">
//                     {receipts.length} receipt(s) attached
//                   </p>
//                 </div>

//                 {canAttach && (
//                   <button
//                     type="button"
//                     className={buttonSecondary}
//                     onClick={() => setShowAttach(true)}
//                   >
//                     <Paperclip size={16} />
//                     Attach receipt
//                   </button>
//                 )}
//               </div>

//               {receipts.length === 0 ? (
//                 <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
//                   <Package
//                     className="mx-auto text-gray-400"
//                     size={28}
//                   />

//                   <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
//                     No stock receipts attached
//                   </p>

//                   {canAttach && (
//                     <p className="mt-1 text-xs text-gray-500">
//                       Attach posted receipts from this supplier.
//                     </p>
//                   )}
//                 </div>
//               ) : (
//                 <div className="space-y-2">
//                   {receipts.map((receipt) => {
//                     const receiptId = receipt.id;
//                     const detail = receiptDetails[receiptId];

//                     return (
//                       <div
//                         key={receiptId}
//                         className="rounded-xl border border-gray-200 p-3 dark:border-gray-800"
//                       >
//                         <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//                           <div className="min-w-0">
//                             <p className="font-semibold text-gray-900 dark:text-white">
//                               {receipt.receiptNumber}
//                             </p>

//                             <p className="mt-1 text-xs text-gray-500">
//                               Received: {formatDate(receipt.receivedAt)}
//                             </p>

//                             <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
//                               Product purchase total:{" "}
//                               {formatMoney(receipt.productPurchaseTotal)}
//                             </p>

//                             <p className="mt-1 text-xs text-gray-500">
//                               Receipt invoice total:{" "}
//                               {formatMoney(receipt.invoiceTotal)}
//                             </p>
//                           </div>

//                           <div className="flex items-center gap-2">
//                             <button
//                               type="button"
//                               onClick={() => loadReceipt(receiptId)}
//                               className={`${buttonSecondary} flex-1 sm:flex-none`}
//                               disabled={loadingReceiptId === receiptId}
//                             >
//                               {loadingReceiptId === receiptId ? (
//                                 <Loader2
//                                   size={15}
//                                   className="animate-spin"
//                                 />
//                               ) : (
//                                 <Eye size={15} />
//                               )}

//                               {detail ? "Hide items" : "View items"}
//                             </button>

//                             {canAttach && (
//                               <button
//                                 type="button"
//                                 onClick={() =>
//                                   setConfirmation({
//                                     type: "detach",
//                                     receiptId,
//                                   })
//                                 }
//                                 className="rounded-xl border border-red-200 p-2.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-500/10"
//                                 title="Detach receipt"
//                                 disabled={isDetaching}
//                               >
//                                 <Trash2 size={16} />
//                               </button>
//                             )}
//                           </div>
//                         </div>

//                         {detail && (
//                           <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
//                             <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
//                               Receipt items
//                             </p>

//                             <div className="space-y-2">
//                               {(detail.items ?? []).map((item, index) => (
//                                 <div
//                                   key={item.id ?? index}
//                                   className="flex flex-col gap-1 rounded-lg bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:bg-gray-900"
//                                 >
//                                   <div>
//                                     <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
//                                       {item.productBatch?.product?.name ??
//                                         item.productName ??
//                                         "Unknown product"}
//                                     </p>

//                                     <p className="text-xs text-gray-500">
//                                       SKU:{" "}
//                                       {item.productBatch?.product?.sku ?? "—"}
//                                     </p>
//                                   </div>

//                                   <span className="text-sm text-gray-600 dark:text-gray-400">
//                                     {item.receivedQuantity ??
//                                       item.quantity ??
//                                       "—"}{" "}
//                                     {item.purchaseUnit?.name ??
//                                       item.unit?.name ??
//                                       ""}
//                                   </span>
//                                 </div>
//                               ))}
//                             </div>
//                           </div>
//                         )}
//                       </div>
//                     );
//                   })}
//                 </div>
//               )}

//               {receiptError && (
//                 <p className="mt-2 text-sm text-red-600 dark:text-red-400">
//                   {receiptError}
//                 </p>
//               )}
//             </section>

//             {/* CONSOLIDATED PRODUCT SUMMARY */}

//             <section>
//               <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//                 <div>
//                   <h3 className="font-bold text-gray-900 dark:text-white">
//                     Consolidated product summary
//                   </h3>

//                   <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
//                     Products combined across all attached stock receipts.
//                   </p>
//                 </div>

//                 <button
//                   type="button"
//                   className={buttonSecondary}
//                   onClick={loadAllReceiptItems}
//                   disabled={
//                     isLoadingAllReceipts ||
//                     loadedReceiptCount === receipts.length ||
//                     receipts.length === 0
//                   }
//                 >
//                   {isLoadingAllReceipts ? (
//                     <Loader2 size={15} className="animate-spin" />
//                   ) : (
//                     <Package size={15} />
//                   )}

//                   {isLoadingAllReceipts
//                     ? "Loading receipts..."
//                     : loadedReceiptCount === receipts.length
//                       ? "All products loaded"
//                       : "Load all receipt items"}
//                 </button>
//               </div>

//               <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
//                 <span>
//                   {loadedReceiptCount} of {receipts.length} receipts loaded
//                 </span>

//                 <span>
//                   {consolidatedProducts.length} unique product(s)
//                 </span>
//               </div>

//               {receipts.length === 0 ? (
//                 <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
//                   <Package
//                     size={28}
//                     className="mx-auto text-gray-400"
//                   />

//                   <p className="mt-2 text-sm text-gray-500">
//                     Attach stock receipts to see their products here.
//                   </p>
//                 </div>
//               ) : consolidatedProducts.length === 0 ? (
//                 <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
//                   <Package
//                     size={28}
//                     className="mx-auto text-gray-400"
//                   />

//                   <p className="mt-2 text-sm text-gray-500">
//                     Load receipt items to build the consolidated product summary.
//                   </p>
//                 </div>
//               ) : (
//                 <ConsolidatedProducts products={consolidatedProducts} />
//               )}
//             </section>

//             {/* PAYMENT HISTORY */}

//             <section>
//               <h3 className="mb-3 font-bold text-gray-900 dark:text-white">
//                 Payment history
//               </h3>

//               {isLoadingPayments ? (
//                 <div className="flex items-center gap-2 py-5 text-sm text-gray-500">
//                   <Loader2 size={16} className="animate-spin" />
//                   Loading payment history...
//                 </div>
//               ) : payments.length === 0 ? (
//                 <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
//                   <Wallet
//                     className="mx-auto text-gray-400"
//                     size={28}
//                   />

//                   <p className="mt-2 text-sm text-gray-500">
//                     No payments recorded yet.
//                   </p>
//                 </div>
//               ) : (
//                 <>
//                   {/* MOBILE PAYMENT CARDS */}

//                   <div className="space-y-3 md:hidden">
//                     {payments.map((payment) => (
//                       <div key={payment.id} className={mobileCard}>
//                         <div className="flex items-start justify-between gap-3">
//                           <div>
//                             <p className={mobileLabel}>Payment amount</p>

//                             <p className="mt-1 text-lg font-bold text-green-700 dark:text-green-400">
//                               {formatMoney(payment.amount)}
//                             </p>
//                           </div>

//                           <div className="rounded-lg bg-green-50 p-2 text-green-700 dark:bg-green-500/10 dark:text-green-400">
//                             <Wallet size={17} />
//                           </div>
//                         </div>

//                         <div className="mt-3 grid grid-cols-2 gap-4">
//                           <MobileInfo
//                             label="Date"
//                             value={formatDate(payment.paidAt)}
//                             icon={CalendarDays}
//                           />

//                           <MobileInfo
//                             label="Method"
//                             value={payment.method?.replaceAll("_", " ")}
//                             icon={CreditCard}
//                           />

//                           <div className="col-span-2">
//                             <MobileInfo
//                               label="Reference"
//                               value={payment.referenceNumber || "—"}
//                               icon={Hash}
//                             />
//                           </div>
//                         </div>
//                       </div>
//                     ))}
//                   </div>

//                   {/* DESKTOP PAYMENT TABLE */}

//                   <div className="hidden overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 md:block">
//                     <table className="w-full min-w-[600px] text-left text-sm">
//                       <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900">
//                         <tr>
//                           <th className="px-4 py-3">Date</th>
//                           <th className="px-4 py-3">Method</th>
//                           <th className="px-4 py-3">Reference</th>
//                           <th className="px-4 py-3 text-right">Amount</th>
//                         </tr>
//                       </thead>

//                       <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
//                         {payments.map((payment) => (
//                           <tr key={payment.id}>
//                             <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
//                               {formatDate(payment.paidAt)}
//                             </td>

//                             <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
//                               {payment.method?.replaceAll("_", " ")}
//                             </td>

//                             <td className="px-4 py-3 text-gray-500">
//                               {payment.referenceNumber || "—"}
//                             </td>

//                             <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
//                               {formatMoney(payment.amount)}
//                             </td>
//                           </tr>
//                         ))}
//                       </tbody>
//                     </table>
//                   </div>
//                 </>
//               )}
//             </section>

//             {/* LEGACY NOTES */}

//             {invoice.notes && (
//               <section className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
//                 <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
//                   Invoice notes and history
//                 </h3>

//                 <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
//                   {invoice.notes}
//                 </p>
//               </section>
//             )}

//             {/* ACTIONS */}

//             <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 dark:border-gray-800">
//               {isVoided && (
//                 <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
//                   This invoice has been voided and cannot receive payments.
//                 </div>
//               )}

//               {isOpen && (
//                 <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
//                   This invoice is still open. Finalize it before recording supplier payments.
//                 </div>
//               )}

//               {isFinalized && (
//                 <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700 dark:bg-green-500/10 dark:text-green-300">
//                   This invoice is finalized. You can still record payments against its outstanding balance.
//                 </div>
//               )}

//               <div className="flex flex-wrap justify-end gap-2">
//                 {canEdit && (
//                   <button
//                     type="button"
//                     className={buttonSecondary}
//                     onClick={onEdit}
//                     disabled={isUpdating}
//                   >
//                     <Pencil size={16} />
//                     Edit invoice
//                   </button>
//                 )}

//                 {canPay && (
//                   <button
//                     type="button"
//                     className={buttonPrimary}
//                     onClick={() => setShowPayment(true)}
//                   >
//                     <CreditCard size={16} />
//                     Record payment
//                   </button>
//                 )}

//                 {canFinalize && (
//                   <button
//                     type="button"
//                     className={buttonPrimary}
//                     onClick={() =>
//                       setConfirmation({ type: "finalize" })
//                     }
//                     disabled={isFinalizing}
//                   >
//                     <CheckCircle2 size={16} />
//                     Finalize invoice
//                   </button>
//                 )}

//                 {isOpen && (
//                   <button
//                     type="button"
//                     className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-500/10"
//                     onClick={() =>
//                       setConfirmation({ type: "void" })
//                     }
//                     disabled={isVoiding}
//                   >
//                     <Ban size={16} />
//                     Void invoice
//                   </button>
//                 )}
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       {showAttach && (
//         <AttachReceiptsDialog
//           receipts={availableReceipts}
//           isAttaching={isAttaching}
//           onAttach={onAttach}
//           onClose={() => setShowAttach(false)}
//         />
//       )}

//       {showPayment && (
//         <PaymentDialog
//           outstanding={outstanding}
//           isSaving={isRecordingPayment}
//           onSubmit={onRecordPayment}
//           onClose={() => setShowPayment(false)}
//         />
//       )}

//       {confirmation && (
//         <ConfirmationDialog
//           title={
//             confirmation.type === "detach"
//               ? "Detach stock receipt?"
//               : confirmation.type === "finalize"
//                 ? "Finalize supplier invoice?"
//                 : "Void supplier invoice?"
//           }
//           description={
//             confirmation.type === "detach"
//               ? "This will remove the selected stock receipt from this invoice. The receipt itself and its inventory records will not be deleted."
//               : confirmation.type === "finalize"
//                 ? "After finalization, you will no longer be able to attach or detach stock receipts or edit the invoice. You can still record payments."
//                 : "This will void the supplier invoice. The backend will reject this action if the invoice still has attached receipts or recorded payments."
//           }
//           confirmLabel={
//             confirmation.type === "detach"
//               ? "Detach receipt"
//               : confirmation.type === "finalize"
//                 ? "Finalize invoice"
//                 : "Void invoice"
//           }
//           danger={confirmation.type === "void"}
//           isSaving={
//             confirmation.type === "detach"
//               ? isDetaching
//               : confirmation.type === "finalize"
//                 ? isFinalizing
//                 : isVoiding
//           }
//           onClose={() => setConfirmation(null)}
//           onConfirm={async (reason) => {
//             if (confirmation.type === "detach") {
//               await onDetach(confirmation.receiptId);
//             }

//             if (confirmation.type === "finalize") {
//               await onFinalize();
//             }

//             if (confirmation.type === "void") {
//               await onVoid(reason);
//             }
//           }}
//         />
//       )}
//     </>
//   );
// }

// // ==================================================
// // MAIN MANAGEMENT PAGE
// // ==================================================

// export default function SupplierInvoiceManagement({
//   invoices = [],
//   pagination,
//   filters,
//   suppliers = [],
//   availableReceipts = [],
//   selectedInvoice,
//   payments = [],
//   paymentSummary,
//   isLoading = false,
//   isLoadingDetails = false,
//   isLoadingPayments = false,
//   isError = false,
//   error,
//   isCreating = false,
//   isUpdating = false,
//   isAttaching = false,
//   isDetaching = false,
//   isRecordingPayment = false,
//   isFinalizing = false,
//   isVoiding = false,
//   onFiltersChange,
//   onCreateInvoice,
//   onUpdateInvoice,
//   onOpenInvoice,
//   onCloseInvoice,
//   onAttachReceipt,
//   onDetachReceipt,
//   onRecordPayment,
//   onFinalizeInvoice,
//   onVoidInvoice,
//   onFetchReceipt,
//   onRetry,
// }) {
//   const [showCreate, setShowCreate] = useState(false);
//   const [editingInvoice, setEditingInvoice] = useState(null);

//   const [searchValue, setSearchValue] = useState(
//     filters?.search ?? ""
//   );

//   const totalInvoices =
//     pagination?.total ??
//     pagination?.totalItems ??
//     invoices.length;

//   const totalPages =
//     pagination?.totalPages ??
//     Math.max(
//       1,
//       Math.ceil(totalInvoices / (filters?.limit ?? 20))
//     );

//   const currentPage =
//     pagination?.page ??
//     pagination?.currentPage ??
//     filters?.page ??
//     1;

//   const supplierOptions = useMemo(
//     () => [
//       { value: "", label: "All suppliers" },
//       ...getSupplierOptions(suppliers),
//     ],
//     [suppliers]
//   );

//   const summary = useMemo(() => {
//     return invoices.reduce(
//       (acc, invoice) => {
//         acc.total += 1;

//         if (invoice.status === "OPEN") acc.open += 1;
//         if (invoice.status === "FINALIZED") acc.finalized += 1;
//         if (invoice.status === "VOIDED") acc.voided += 1;

//         acc.invoiceValue += Number(invoice.invoiceTotal ?? 0);

//         return acc;
//       },
//       {
//         total: 0,
//         open: 0,
//         finalized: 0,
//         voided: 0,
//         invoiceValue: 0,
//       }
//     );
//   }, [invoices]);

//   const handleSearch = (event) => {
//     const value = event.target.value;

//     setSearchValue(value);

//     onFiltersChange?.({
//       search: value,
//       page: 1,
//     });
//   };

//   const handleFilter = (field, value) => {
//     onFiltersChange?.({
//       [field]: value,
//       page: 1,
//     });
//   };

//   const handleCreate = async (data) => {
//     await onCreateInvoice(data);
//     setShowCreate(false);
//   };

//   const handleUpdate = async (data) => {
//     if (!editingInvoice) return;

//     await onUpdateInvoice(editingInvoice.id, data);
//     setEditingInvoice(null);
//   };

//   const selectedInvoiceId = selectedInvoice?.id;

//   return (
//     <div className="space-y-6">
//       {/* PAGE HEADER */}

//       <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
//         <div>
//           <div className="flex items-center gap-2">
//             <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-500/10 dark:text-green-400">
//               <Receipt size={22} />
//             </div>

//             <div>
//               <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
//                 Supplier Invoices
//               </h1>

//               <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
//                 Manage supplier invoices, stock receipts, and payments.
//               </p>
//             </div>
//           </div>
//         </div>

//         <button
//           type="button"
//           className={buttonPrimary}
//           onClick={() => setShowCreate(true)}
//         >
//           <Plus size={18} />
//           Create invoice
//         </button>
//       </div>

//       {/* SUMMARY CARDS */}

//       <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
//         <SummaryCard
//           title="Invoices loaded"
//           value={summary.total}
//           icon={FileText}
//           description={`${totalInvoices} total records`}
//         />

//         <SummaryCard
//           title="Open invoices"
//           value={summary.open}
//           icon={AlertCircle}
//           description="Invoices awaiting finalization"
//         />

//         <SummaryCard
//           title="Finalized invoices"
//           value={summary.finalized}
//           icon={CheckCircle2}
//           description="Locked invoice receipts"
//         />

//         <SummaryCard
//           title="Loaded invoice value"
//           value={formatMoney(summary.invoiceValue)}
//           icon={Wallet}
//           description="Value of invoices on this page"
//         />
//       </div>

//       {/* FILTERS */}

//       <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
//         <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(220px,1fr)_180px_220px_auto]">
//           <div className="relative">
//             <Search
//               size={18}
//               className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
//             />

//             <input
//               className={`${inputClass} pl-10`}
//               value={searchValue}
//               onChange={handleSearch}
//               placeholder="Search invoice number or supplier..."
//             />
//           </div>

//           <Select
//             options={STATUS_OPTIONS}
//             value={getSelectedOption(
//               STATUS_OPTIONS,
//               filters?.status ?? ""
//             )}
//             onChange={(option) =>
//               handleFilter("status", option?.value ?? "")
//             }
//             placeholder="Filter by status"
//             isClearable={false}
//           />

//           <Select
//             options={supplierOptions}
//             value={getSelectedOption(
//               supplierOptions,
//               filters?.supplierId ?? ""
//             )}
//             onChange={(option) =>
//               handleFilter("supplierId", option?.value ?? "")
//             }
//             placeholder="Filter by supplier"
//             isClearable={false}
//           />

//           <button
//             type="button"
//             className={buttonSecondary}
//             onClick={onRetry}
//             disabled={isLoading}
//           >
//             <RefreshCw
//               size={16}
//               className={isLoading ? "animate-spin" : ""}
//             />

//             Refresh
//           </button>
//         </div>
//       </div>

//       {/* INVOICE RECORDS */}

//       <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
//         <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
//           <div>
//             <h2 className="font-bold text-gray-900 dark:text-white">
//               Invoice records
//             </h2>

//             <p className="mt-1 text-xs text-gray-500">
//               Review supplier invoices and payment status.
//             </p>
//           </div>

//           <span className="text-sm text-gray-500">
//             {totalInvoices} invoice(s)
//           </span>
//         </div>

//         {isLoading ? (
//           <div className="flex flex-col items-center justify-center gap-3 py-16">
//             <Loader2
//               size={28}
//               className="animate-spin text-green-600"
//             />

//             <p className="text-sm text-gray-500">
//               Loading supplier invoices...
//             </p>
//           </div>
//         ) : isError ? (
//           <div className="px-5 py-14 text-center">
//             <AlertCircle
//               size={32}
//               className="mx-auto text-red-500"
//             />

//             <p className="mt-3 font-semibold text-gray-900 dark:text-white">
//               Could not load supplier invoices
//             </p>

//             <p className="mt-1 text-sm text-gray-500">
//               {getErrorMessage(error)}
//             </p>

//             <button
//               type="button"
//               className={`${buttonPrimary} mt-4`}
//               onClick={onRetry}
//             >
//               <RefreshCw size={16} />
//               Try again
//             </button>
//           </div>
//         ) : invoices.length === 0 ? (
//           <div className="px-5 py-16 text-center">
//             <FileText
//               size={36}
//               className="mx-auto text-gray-400"
//             />

//             <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
//               No supplier invoices found
//             </h3>

//             <p className="mt-1 text-sm text-gray-500">
//               Create an invoice to start attaching stock receipts and recording payments.
//             </p>

//             <button
//               type="button"
//               className={`${buttonPrimary} mt-4`}
//               onClick={() => setShowCreate(true)}
//             >
//               <Plus size={17} />
//               Create invoice
//             </button>
//           </div>
//         ) : (
//           <>
//             {/* MOBILE INVOICE CARDS */}

//             <div className="space-y-3 p-3 sm:p-4 md:hidden">
//               {invoices.map((invoice) => (
//                 <div key={invoice.id} className={mobileCard}>
//                   <div className="flex items-start justify-between gap-3">
//                     <div className="min-w-0">
//                       <p className="break-all font-semibold text-gray-900 dark:text-white">
//                         {invoice.invoiceNumber}
//                       </p>

//                       <p className="mt-1 break-words text-xs text-gray-500">
//                         {invoice.supplierInvoiceNumber ||
//                           "No supplier reference"}
//                       </p>
//                     </div>

//                     <StatusBadge status={invoice.status} />
//                   </div>

//                   <div className="mt-4 grid grid-cols-2 gap-4">
//                     <MobileInfo
//                       label="Supplier"
//                       value={
//                         invoice.supplierName ??
//                         invoice.supplier?.name ??
//                         "—"
//                       }
//                     />

//                     <MobileInfo
//                       label="Created"
//                       value={formatDate(invoice.createdAt)}
//                       icon={CalendarDays}
//                     />
//                   </div>

//                   <div className={`${mobileDivider} mt-4 pt-3`}>
//                     <div className="flex items-center justify-between gap-3">
//                       <div>
//                         <p className={mobileLabel}>Invoice total</p>

//                         <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
//                           {formatMoney(invoice.invoiceTotal)}
//                         </p>
//                       </div>

//                       <button
//                         type="button"
//                         className={buttonSecondary}
//                         onClick={() => onOpenInvoice(invoice.id)}
//                       >
//                         <Eye size={15} />
//                         View
//                       </button>
//                     </div>
//                   </div>
//                 </div>
//               ))}
//             </div>

//             {/* DESKTOP INVOICE TABLE */}

//             <div className="hidden overflow-x-auto md:block">
//               <table className="w-full min-w-[750px] text-left text-sm">
//                 <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-950">
//                   <tr>
//                     <th className="px-5 py-4">Invoice</th>
//                     <th className="px-5 py-4">Supplier</th>
//                     <th className="px-5 py-4">Created</th>
//                     <th className="px-5 py-4 text-right">Total</th>
//                     <th className="px-5 py-4">Status</th>
//                     <th className="px-5 py-4 text-right">Action</th>
//                   </tr>
//                 </thead>

//                 <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
//                   {invoices.map((invoice) => (
//                     <tr
//                       key={invoice.id}
//                       className="transition hover:bg-gray-50 dark:hover:bg-gray-800/50"
//                     >
//                       <td className="px-5 py-4">
//                         <p className="font-semibold text-gray-900 dark:text-white">
//                           {invoice.invoiceNumber}
//                         </p>

//                         <p className="mt-1 text-xs text-gray-500">
//                           {invoice.supplierInvoiceNumber ||
//                             "No supplier reference"}
//                         </p>
//                       </td>

//                       <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
//                         {invoice.supplierName ??
//                           invoice.supplier?.name ??
//                           "—"}
//                       </td>

//                       <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
//                         {formatDate(invoice.createdAt)}
//                       </td>

//                       <td className="px-5 py-4 text-right font-semibold text-gray-900 dark:text-white">
//                         {formatMoney(invoice.invoiceTotal)}
//                       </td>

//                       <td className="px-5 py-4">
//                         <StatusBadge status={invoice.status} />
//                       </td>

//                       <td className="px-5 py-4 text-right">
//                         <button
//                           type="button"
//                           className={buttonSecondary}
//                           onClick={() => onOpenInvoice(invoice.id)}
//                         >
//                           <Eye size={15} />
//                           View
//                         </button>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>

//             {/* PAGINATION */}

//             <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
//               <p className="text-sm text-gray-500">
//                 Page {currentPage} of {totalPages}
//               </p>

//               <div className="flex items-center gap-2">
//                 <button
//                   type="button"
//                   className={buttonSecondary}
//                   disabled={currentPage <= 1 || isLoading}
//                   onClick={() =>
//                     onFiltersChange?.({
//                       page: currentPage - 1,
//                     })
//                   }
//                 >
//                   <ChevronLeft size={16} />
//                   Previous
//                 </button>

//                 <button
//                   type="button"
//                   className={buttonSecondary}
//                   disabled={
//                     currentPage >= totalPages || isLoading
//                   }
//                   onClick={() =>
//                     onFiltersChange?.({
//                       page: currentPage + 1,
//                     })
//                   }
//                 >
//                   Next
//                   <ChevronRight size={16} />
//                 </button>
//               </div>
//             </div>
//           </>
//         )}
//       </div>

//       {/* CREATE MODAL */}

//       {showCreate && (
//         <InvoiceForm
//           suppliers={suppliers}
//           isSaving={isCreating}
//           onClose={() => setShowCreate(false)}
//           onSubmit={handleCreate}
//         />
//       )}

//       {/* EDIT MODAL */}

//       {editingInvoice && (
//         <InvoiceForm
//           suppliers={suppliers}
//           initialData={editingInvoice}
//           isSaving={isUpdating}
//           onClose={() => setEditingInvoice(null)}
//           onSubmit={handleUpdate}
//         />
//       )}

//       {/* DETAILS MODAL */}

//       {selectedInvoiceId &&
//         (isLoadingDetails || !selectedInvoice ? (
//           <div className={modalOverlay}>
//             <div className={`${modalPanel} max-w-md p-10 text-center`}>
//               <Loader2
//                 size={30}
//                 className="mx-auto animate-spin text-green-600"
//               />

//               <p className="mt-3 text-sm text-gray-500">
//                 Loading invoice details...
//               </p>

//               <button
//                 type="button"
//                 className={`${buttonSecondary} mt-5`}
//                 onClick={onCloseInvoice}
//               >
//                 Close
//               </button>
//             </div>
//           </div>
//         ) : (
//           <InvoiceDetails
//             key={selectedInvoice.id}
//             invoice={selectedInvoice}
//             payments={payments}
//             paymentSummary={paymentSummary}
//             isLoadingPayments={isLoadingPayments}
//             availableReceipts={availableReceipts.filter(
//               (receipt) =>
//                 receipt.supplierId === selectedInvoice.supplierId
//             )}
//             isDetaching={isDetaching}
//             isAttaching={isAttaching}
//             isRecordingPayment={isRecordingPayment}
//             isFinalizing={isFinalizing}
//             isVoiding={isVoiding}
//             isUpdating={isUpdating}
//             onClose={onCloseInvoice}
//             onAttach={onAttachReceipt}
//             onDetach={onDetachReceipt}
//             onRecordPayment={onRecordPayment}
//             onFinalize={onFinalizeInvoice}
//             onVoid={onVoidInvoice}
//             onEdit={() => setEditingInvoice(selectedInvoice)}
//             onFetchReceipt={onFetchReceipt}
//           />
//         ))}
//     </div>
//   );
// }   "use client";

"use client";

import { useMemo, useState } from "react";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  FileText,
  X,
  Package,
  Wallet,
  CheckCircle2,
  AlertCircle,
  Ban,
  Paperclip,
  Trash2,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Receipt,
  CalendarDays,
  Hash,
  Boxes,
} from "lucide-react";

import Select from "@/components/ui/Select";

// ==================================================
// SELECT OPTIONS
// ==================================================

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "OPEN", label: "Open" },
  { value: "FINALIZED", label: "Finalized" },
  { value: "VOIDED", label: "Voided" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "CASH", label: "Cash" },
  { value: "CBE", label: "CBE" },
  { value: "TELEBIRR", label: "Telebirr" },
  { value: "BANK_TRANSFER", label: "Bank transfer" },
];

// ==================================================
// HELPERS
// ==================================================

const formatMoney = (value) => {
  const amount = Number(value ?? 0);

  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ETB`;
};

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatQuantity = (value) =>
  Number(value ?? 0).toLocaleString("en-US", {
    maximumFractionDigits: 3,
  });

// Keep datetime-local values in the user's local timezone.
const formatLocalDateTime = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    return "";
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

const getInvoiceReceipts = (invoice) => {
  if (!Array.isArray(invoice?.receipts)) return [];

  return invoice.receipts.map((item) => item.receipt ?? item);
};

const getPaidAmount = (invoice, paymentSummary) =>
  Number(
    paymentSummary?.paidAmount ??
      invoice?.paidAmount ??
      invoice?.totalPaid ??
      0
  );

const getOutstanding = (invoice, paymentSummary) => {
  const explicit =
    paymentSummary?.outstandingBalance ??
    paymentSummary?.outstandingAmount ??
    invoice?.outstandingBalance ??
    invoice?.outstandingAmount;

  if (explicit !== undefined && explicit !== null) {
    return Number(explicit);
  }

  return Math.max(
    0,
    Number(invoice?.invoiceTotal ?? 0) -
      getPaidAmount(invoice, paymentSummary)
  );
};

const getPaymentStatus = (invoice, paymentSummary) => {
  const status =
    paymentSummary?.paymentStatus ??
    paymentSummary?.status ??
    invoice?.paymentStatus;

  if (status) return status;

  const total = Number(invoice?.invoiceTotal ?? 0);
  const paid = getPaidAmount(invoice, paymentSummary);

  if (paid <= 0) return "UNPAID";
  if (paid >= total) return "PAID";

  return "PARTIALLY_PAID";
};

const getErrorMessage = (error) =>
  error?.message || "Something went wrong. Please try again.";

const getSupplierOptions = (suppliers, activeOnly = false) =>
  suppliers
    .filter((supplier) =>
      activeOnly ? supplier.isActive !== false : true
    )
    .map((supplier) => ({
      value: supplier.id,
      label: supplier.name,
    }));

const getSelectedOption = (options, value) =>
  options.find((option) => option.value === value) ?? null;

// ==================================================
// CONSOLIDATED PRODUCT HELPER
// ==================================================

const buildConsolidatedProducts = (receipts, receiptDetails) => {
  const products = new Map();

  receipts.forEach((receipt) => {
    const detail = receiptDetails[receipt.id];

    if (!detail || !Array.isArray(detail.items)) return;

    detail.items.forEach((item) => {
      const product = item.productBatch?.product ?? null;

      const productId = item.productId;
      const productName = product?.name ?? "Unknown product";

      const key = productId || productName;

      const receivedQuantity = Number(item.receivedQuantity ?? 0);
      const conversion = Number(item.purchaseUnitConversion ?? 1);
      const purchasePrice = Number(
        item.purchasePricePerPurchaseUnit ?? 0
      );

      const baseQuantity = receivedQuantity * conversion;
      const lineTotal = receivedQuantity * purchasePrice;

      if (!products.has(key)) {
        products.set(key, {
          productId: key,
          name: productName,
          sku: product?.sku ?? "—",
          totalBaseQuantity: 0,
          totalPurchaseCost: 0,
          batches: [],
        });
      }

      const existing = products.get(key);

      existing.totalBaseQuantity += baseQuantity;
      existing.totalPurchaseCost += lineTotal;

      existing.batches.push({
        id: item.id,
        receiptNumber: receipt.receiptNumber,
        batchNumber: item.batchNumber ?? "—",
        receivedQuantity,
        purchaseUnit: item.purchaseUnit?.name ?? "—",
        purchaseUnitAbbreviation:
          item.purchaseUnit?.abbreviation ?? "",
        conversion,
        baseQuantity,
        purchasePrice,
        lineTotal,
        expiryDate: item.expiryDate,
      });
    });
  });

  return Array.from(products.values()).map((product) => ({
    ...product,
    averageBaseUnitCost:
      product.totalBaseQuantity > 0
        ? product.totalPurchaseCost / product.totalBaseQuantity
        : 0,
  }));
};

// ==================================================
// STYLES
// ==================================================

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-green-500 focus:ring-2 focus:ring-green-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

const labelClass =
  "mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300";

const buttonPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50";

const buttonSecondary =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800";

const modalOverlay =
  "fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-[2px] sm:p-6";

const modalPanel =
  "max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-950";

const mobileCard =
  "rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950";

const mobileLabel =
  "text-xs text-gray-500 dark:text-gray-400";

const mobileValue =
  "mt-1 break-words text-sm font-semibold text-gray-900 dark:text-white";

const mobileDivider =
  "border-t border-gray-100 dark:border-gray-800";

// ==================================================
// DATE PICKER STYLES (INJECTED)
// ==================================================

function DatePickerStyles() {
  return (
    <style jsx global>{`
      .supplier-payment-datepicker {
        font-family: inherit;
        border: 1px solid #e5e7eb;
        border-radius: 0.75rem;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1),
          0 8px 10px -6px rgba(0, 0, 0, 0.1);
        background: #ffffff;
      }

      .dark .supplier-payment-datepicker {
        background: #030712;
        border-color: #1f2937;
        color: #f3f4f6;
      }

      .supplier-payment-datepicker .react-datepicker__header {
        background: #f9fafb;
        border-bottom: 1px solid #e5e7eb;
        border-radius: 0.75rem 0.75rem 0 0;
        padding-top: 0.75rem;
      }

      .dark .supplier-payment-datepicker .react-datepicker__header {
        background: #111827;
        border-bottom-color: #1f2937;
      }

      .supplier-payment-datepicker .react-datepicker__current-month,
      .supplier-payment-datepicker .react-datepicker-time__header {
        font-size: 0.875rem;
        font-weight: 600;
        color: #111827;
      }

      .dark .supplier-payment-datepicker .react-datepicker__current-month,
      .dark .supplier-payment-datepicker .react-datepicker-time__header {
        color: #f9fafb;
      }

      .supplier-payment-datepicker .react-datepicker__day-name {
        color: #6b7280;
        font-size: 0.75rem;
      }

      .dark .supplier-payment-datepicker .react-datepicker__day-name {
        color: #9ca3af;
      }

      .supplier-payment-datepicker .react-datepicker__day {
        border-radius: 0.5rem;
        color: #111827;
        font-size: 0.8125rem;
        line-height: 1.75rem;
      }

      .dark .supplier-payment-datepicker .react-datepicker__day {
        color: #e5e7eb;
      }

      .supplier-payment-datepicker .react-datepicker__day:hover {
        background: #dcfce7;
        color: #166534;
      }

      .dark .supplier-payment-datepicker .react-datepicker__day:hover {
        background: rgba(34, 197, 94, 0.15);
        color: #86efac;
      }

      .supplier-payment-datepicker
        .react-datepicker__day--selected,
      .supplier-payment-datepicker
        .react-datepicker__day--keyboard-selected {
        background: #16a34a;
        color: #ffffff;
      }

      .supplier-payment-datepicker
        .react-datepicker__day--selected:hover {
        background: #15803d;
        color: #ffffff;
      }

      .supplier-payment-datepicker .react-datepicker__day--today {
        font-weight: 700;
      }

      .supplier-payment-datepicker .react-datepicker__time-container {
        border-left: 1px solid #e5e7eb;
      }

      .dark .supplier-payment-datepicker .react-datepicker__time-container {
        border-left-color: #1f2937;
      }

      .supplier-payment-datepicker .react-datepicker__time {
        background: #ffffff;
      }

      .dark .supplier-payment-datepicker .react-datepicker__time {
        background: #030712;
      }

      .supplier-payment-datepicker
        .react-datepicker__time-list-item {
        font-size: 0.8125rem;
        color: #111827;
        padding: 0.375rem 0.75rem !important;
        border-radius: 0.375rem;
        margin: 0.125rem 0.25rem;
      }

      .dark
        .supplier-payment-datepicker
        .react-datepicker__time-list-item {
        color: #e5e7eb;
      }

      .supplier-payment-datepicker
        .react-datepicker__time-list-item:hover {
        background: #dcfce7 !important;
        color: #166534 !important;
      }

      .dark
        .supplier-payment-datepicker
        .react-datepicker__time-list-item:hover {
        background: rgba(34, 197, 94, 0.15) !important;
        color: #86efac !important;
      }

      .supplier-payment-datepicker
        .react-datepicker__time-list-item--selected {
        background: #16a34a !important;
        color: #ffffff !important;
        font-weight: 600;
      }

      .supplier-payment-datepicker
        .react-datepicker__time-list-item--selected:hover {
        background: #15803d !important;
        color: #ffffff !important;
      }

      .supplier-payment-datepicker .react-datepicker__navigation {
        top: 0.75rem;
      }

      .supplier-payment-datepicker
        .react-datepicker__navigation-icon::before {
        border-color: #6b7280;
      }

      .dark
        .supplier-payment-datepicker
        .react-datepicker__navigation-icon::before {
        border-color: #9ca3af;
      }

      .supplier-payment-datepicker .react-datepicker__close-icon::after {
        background: #16a34a;
        font-size: 0.875rem;
      }

      .supplier-payment-datepicker
        .react-datepicker__close-icon:hover::after {
        background: #15803d;
      }

      /* Mobile responsiveness */
      @media (max-width: 640px) {
        .supplier-payment-datepicker {
          width: 100% !important;
          max-width: 320px;
          font-size: 0.8125rem;
        }

        .supplier-payment-datepicker .react-datepicker__day {
          font-size: 0.75rem;
          line-height: 1.5rem;
          margin: 0.125rem;
        }

        .supplier-payment-datepicker .react-datepicker__day-name {
          font-size: 0.6875rem;
        }

        .supplier-payment-datepicker .react-datepicker__current-month,
        .supplier-payment-datepicker .react-datepicker-time__header {
          font-size: 0.8125rem;
        }

        .supplier-payment-datepicker
          .react-datepicker__time-list-item {
          font-size: 0.75rem;
          padding: 0.25rem 0.5rem !important;
        }

        .supplier-payment-datepicker
          .react-datepicker__time-container {
          width: 90px;
        }
      }

      /* Make popper responsive and prevent overflow */
      .react-datepicker-popper {
        z-index: 70 !important;
      }

      @media (max-width: 640px) {
        .react-datepicker-popper {
          width: 100% !important;
          max-width: 320px;
        }
      }
    `}</style>
  );
}

// ==================================================
// SMALL COMPONENTS
// ==================================================

function StatusBadge({ status }) {
  const styles = {
    OPEN: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
    FINALIZED:
      "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300",
    VOIDED:
      "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300",
    PAID:
      "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300",
    UNPAID:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    PARTIALLY_PAID:
      "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ||
        "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
      }`}
    >
      {(status || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function ModalHeader({ title, subtitle, onClose }) {
  return (
    <div className="sticky top-0 z-10 flex items-start justify-between border-b border-gray-200 bg-white px-5 py-4 dark:border-gray-800 dark:bg-gray-950 sm:px-6">
      <div>
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {subtitle}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 dark:hover:bg-gray-800"
        aria-label="Close"
      >
        <X size={19} />
      </button>
    </div>
  );
}

function SummaryCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {title}
          </p>

          <p className="mt-2 break-words text-xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>

          {description && (
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {description}
            </p>
          )}
        </div>

        <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-500/10 dark:text-green-400">
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function MobileInfo({ label, value, icon: Icon }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        {Icon && <Icon size={13} className="text-gray-400" />}
        <p className={mobileLabel}>{label}</p>
      </div>

      <p className={mobileValue}>{value ?? "—"}</p>
    </div>
  );
}

// ==================================================
// CREATE / EDIT INVOICE FORM
// ==================================================

function InvoiceForm({
  suppliers,
  initialData,
  isSaving,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    supplierId: initialData?.supplierId ?? "",
    supplierInvoiceNumber:
      initialData?.supplierInvoiceNumber ?? "",
  });

  const [formError, setFormError] = useState("");

  const supplierOptions = useMemo(
    () => getSupplierOptions(suppliers, true),
    [suppliers]
  );

  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!initialData && !form.supplierId) {
      setFormError("Please select a supplier.");
      return;
    }

    const supplierInvoiceNumber =
      form.supplierInvoiceNumber.trim();

    if (!supplierInvoiceNumber) {
      setFormError("Supplier invoice reference is required.");
      return;
    }

    const payload = {
      supplierInvoiceNumber,
    };

    if (!initialData) {
      payload.supplierId = form.supplierId;
    }

    try {
      await onSubmit(payload);
      onClose();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <div className={modalOverlay}>
      <div className={modalPanel}>
        <ModalHeader
          title={
            initialData
              ? "Edit Supplier Invoice"
              : "Create Supplier Invoice"
          }
          subtitle={
            initialData
              ? "Update the supplier invoice reference."
              : "Create an invoice using the supplier and their invoice reference."
          }
          onClose={onClose}
        />

        <form
          onSubmit={handleSubmit}
          className="space-y-5 p-5 sm:p-6"
        >
          {!initialData ? (
            <div>
              <label className={labelClass}>Supplier *</label>

              <Select
                options={supplierOptions}
                value={getSelectedOption(
                  supplierOptions,
                  form.supplierId
                )}
                onChange={(option) =>
                  updateField("supplierId", option?.value ?? "")
                }
                placeholder="Select supplier"
                isDisabled={isSaving}
                isClearable
              />
            </div>
          ) : (
            <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Supplier
              </p>

              <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                {initialData.supplierName ??
                  initialData.supplier?.name ??
                  "—"}
              </p>
            </div>
          )}

          <div>
            <label className={labelClass}>
              Supplier invoice reference *
            </label>

            <input
              className={inputClass}
              value={form.supplierInvoiceNumber}
              onChange={(event) =>
                updateField(
                  "supplierInvoiceNumber",
                  event.target.value
                )
              }
              placeholder="Enter supplier invoice number"
              maxLength={100}
              required
              disabled={isSaving}
            />

            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
              Enter the reference printed on the supplier's invoice.
              Use the same reference when adding more deliveries
              belonging to this invoice.
            </p>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-500/10">
            <div className="flex items-start gap-3">
              <Receipt
                size={19}
                className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400"
              />

              <div>
                <p className="text-sm font-semibold text-blue-800 dark:text-blue-200">
                  Invoice totals are calculated automatically
                </p>

                <p className="mt-1 text-xs leading-5 text-blue-700 dark:text-blue-300">
                  Product purchase total, VAT, transportation,
                  other charges, discounts, and invoice total will
                  be calculated from the posted stock receipts
                  attached to this invoice.
                </p>
              </div>
            </div>
          </div>

          {formError && (
            <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
              {formError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={buttonSecondary}
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={buttonPrimary}
              disabled={isSaving}
            >
              {isSaving && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {initialData ? "Save changes" : "Create invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================================
// ATTACH RECEIPTS DIALOG
// ==================================================

function AttachReceiptsDialog({
  receipts,
  isAttaching,
  onAttach,
  onClose,
}) {
  const [selectedReceiptId, setSelectedReceiptId] =
    useState("");

  const [formError, setFormError] = useState("");

  const handleAttach = async () => {
    if (!selectedReceiptId) {
      setFormError("Please select a stock receipt.");
      return;
    }

    setFormError("");

    try {
      await onAttach(selectedReceiptId);
      onClose();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <div className={modalOverlay}>
      <div className={`${modalPanel} max-w-xl`}>
        <ModalHeader
          title="Attach Stock Receipt"
          subtitle="Choose a posted receipt from this invoice's supplier."
          onClose={onClose}
        />

        <div className="space-y-4 p-5 sm:p-6">
          {receipts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 px-4 py-10 text-center dark:border-gray-700">
              <Package
                size={32}
                className="mx-auto text-gray-400"
              />

              <p className="mt-3 font-semibold text-gray-800 dark:text-white">
                No available stock receipts
              </p>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                There are no unattached, posted receipts for this supplier.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {receipts.map((receipt) => (
                <label
                  key={receipt.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                    selectedReceiptId === receipt.id
                      ? "border-green-500 bg-green-50 dark:bg-green-500/10"
                      : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                  }`}
                >
                  <input
                    type="radio"
                    name="receipt"
                    value={receipt.id}
                    checked={selectedReceiptId === receipt.id}
                    onChange={() =>
                      setSelectedReceiptId(receipt.id)
                    }
                    className="mt-1 accent-green-600"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {receipt.receiptNumber}
                      </p>

                      <StatusBadge status={receipt.status} />
                    </div>

                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      Received: {formatDate(receipt.receivedAt)}
                    </p>

                    <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-gray-200">
                      Product purchase total:{" "}
                      {formatMoney(receipt.productPurchaseTotal)}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}

          {formError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={buttonSecondary}
              onClick={onClose}
              disabled={isAttaching}
            >
              Cancel
            </button>

            <button
              type="button"
              className={buttonPrimary}
              onClick={handleAttach}
              disabled={
                isAttaching ||
                !selectedReceiptId ||
                receipts.length === 0
              }
            >
              {isAttaching && (
                <Loader2 size={16} className="animate-spin" />
              )}

              Attach receipt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// PAYMENT DIALOG
// ==================================================

function PaymentDialog({
  outstanding,
  isSaving,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState({
    amount: "",
    method: "CASH",
    referenceNumber: "",
    notes: "",
    paidAt: formatLocalDateTime(new Date()),
  });

  const [formError, setFormError] = useState("");

  const selectedPaidAt = form.paidAt
    ? new Date(form.paidAt)
    : null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");

    const amount = Number(form.amount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError("Enter a valid payment amount.");
      return;
    }

    if (amount > outstanding + 0.000001) {
      setFormError(
        `Payment cannot exceed the outstanding balance of ${formatMoney(outstanding)}.`
      );
      return;
    }

    try {
      await onSubmit({
        amount: form.amount,
        method: form.method,
        referenceNumber: form.referenceNumber.trim() || null,
        notes: form.notes.trim() || null,
        paidAt: form.paidAt
          ? new Date(form.paidAt).toISOString()
          : undefined,
      });

      onClose();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <div className={modalOverlay}>
      <div className={`${modalPanel} max-w-lg`}>
        <ModalHeader
          title="Record Supplier Payment"
          subtitle="Record a payment made to this supplier."
          onClose={onClose}
        />

        <form
          onSubmit={handleSubmit}
          className="space-y-4 p-5 sm:p-6"
        >
          <div className="rounded-xl bg-green-50 p-4 dark:bg-green-500/10">
            <p className="text-sm text-green-700 dark:text-green-300">
              Outstanding balance
            </p>

            <p className="mt-1 text-2xl font-bold text-green-800 dark:text-green-200">
              {formatMoney(outstanding)}
            </p>
          </div>

          <div>
            <label className={labelClass}>
              Payment amount (ETB) *
            </label>

            <input
              type="number"
              min="0.01"
              max={outstanding}
              step="0.01"
              required
              className={inputClass}
              value={form.amount}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  amount: event.target.value,
                }))
              }
              placeholder="Enter amount"
            />
          </div>

          <div>
            <label className={labelClass}>
              Payment method *
            </label>

            <Select
              options={PAYMENT_METHOD_OPTIONS}
              value={getSelectedOption(
                PAYMENT_METHOD_OPTIONS,
                form.method
              )}
              onChange={(option) =>
                setForm((current) => ({
                  ...current,
                  method: option?.value ?? "CASH",
                }))
              }
              placeholder="Select payment method"
              isDisabled={isSaving}
              isClearable={false}
            />
          </div>

          <div>
            <label className={labelClass}>
              Reference number
            </label>

            <input
              className={inputClass}
              maxLength={100}
              value={form.referenceNumber}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  referenceNumber: event.target.value,
                }))
              }
              placeholder="Transaction reference (optional)"
              disabled={isSaving}
            />
          </div>

          {/* DATE AND TIME PICKER */}

          <div>
            <label className={labelClass}>
              Payment date and time
            </label>

            <DatePickerStyles />

            <DatePicker
              selected={
                selectedPaidAt &&
                !Number.isNaN(selectedPaidAt.getTime())
                  ? selectedPaidAt
                  : null
              }
              onChange={(date) =>
                setForm((current) => ({
                  ...current,
                  paidAt: date
                    ? formatLocalDateTime(date)
                    : "",
                }))
              }
              showTimeSelect
              timeIntervals={15}
              timeCaption="Time"
              dateFormat="dd/MM/yyyy h:mm aa"
              placeholderText="Select payment date and time"
              className={`${inputClass} cursor-pointer`}
              wrapperClassName="w-full"
              popperClassName="z-[70]"
              calendarClassName="supplier-payment-datepicker"
              isClearable
              disabled={isSaving}
              showPopperArrow={false}
              popperPlacement="bottom-start"
              autoComplete="off"
            />

            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400">
              Select the date and time when the payment was made.
            </p>
          </div>

          <div>
            <label className={labelClass}>Notes</label>

            <textarea
              rows={2}
              maxLength={500}
              className={inputClass}
              value={form.notes}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  notes: event.target.value,
                }))
              }
              placeholder="Optional payment notes..."
              disabled={isSaving}
            />
          </div>

          {formError && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={buttonSecondary}
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>

            <button
              type="submit"
              className={buttonPrimary}
              disabled={isSaving || outstanding <= 0}
            >
              {isSaving && (
                <Loader2 size={16} className="animate-spin" />
              )}

              Record payment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================================================
// CONFIRMATION DIALOG
// ==================================================

function ConfirmationDialog({
  title,
  description,
  confirmLabel,
  isSaving,
  danger = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    if (danger && reason.trim().length < 3) {
      setError(
        "Please provide a reason of at least 3 characters."
      );
      return;
    }

    setError("");

    try {
      await onConfirm(danger ? reason.trim() : undefined);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className={modalOverlay}>
      <div className={`${modalPanel} max-w-md`}>
        <ModalHeader title={title} onClose={onClose} />

        <div className="space-y-4 p-5 sm:p-6">
          <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">
            {description}
          </p>

          {danger && (
            <div>
              <label className={labelClass}>
                Reason for voiding *
              </label>

              <textarea
                className={inputClass}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Explain why this invoice is being voided..."
              />
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-4 dark:border-gray-800 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={buttonSecondary}
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleConfirm}
              disabled={isSaving}
              className={
                danger
                  ? "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                  : buttonPrimary
              }
            >
              {isSaving && (
                <Loader2 size={16} className="animate-spin" />
              )}

              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================================================
// CONSOLIDATED PRODUCT TABLE + MOBILE CARDS
// ==================================================

function ConsolidatedProducts({ products }) {
  const combinedTotal = products.reduce(
    (total, product) => total + product.totalPurchaseCost,
    0
  );

  return (
    <section>
      <div className="mb-3">
        <h3 className="font-bold text-gray-900 dark:text-white">
          Consolidated product summary
        </h3>

        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Products combined across all attached stock receipts.
        </p>
      </div>

      {/* MOBILE CARDS */}

      <div className="space-y-3 md:hidden">
        {products.map((product) => (
          <div key={product.productId} className={mobileCard}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 dark:text-white">
                  {product.name}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  SKU: {product.sku}
                </p>
              </div>

              <Package
                size={18}
                className="shrink-0 text-gray-400"
              />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4">
              <MobileInfo
                label="Base quantity"
                value={formatQuantity(product.totalBaseQuantity)}
              />

              <MobileInfo
                label="Average base cost"
                value={formatMoney(product.averageBaseUnitCost)}
              />
            </div>

            <div className={`${mobileDivider} mt-4 pt-3`}>
              <p className={mobileLabel}>Purchase total</p>

              <p className="mt-1 text-base font-bold text-green-700 dark:text-green-400">
                {formatMoney(product.totalPurchaseCost)}
              </p>
            </div>

            <BatchBreakdown product={product} />
          </div>
        ))}

        <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
          <p className={mobileLabel}>
            Combined product purchase total
          </p>

          <p className="mt-1 text-lg font-bold text-green-700 dark:text-green-400">
            {formatMoney(combinedTotal)}
          </p>
        </div>
      </div>

      {/* DESKTOP TABLE */}

      <div className="hidden overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 md:block">
        <table className="w-full min-w-[850px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3 text-right">Base quantity</th>
              <th className="px-4 py-3 text-right">Average base cost</th>
              <th className="px-4 py-3 text-right">Purchase total</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {products.map((product) => (
              <tr key={product.productId}>
                <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                  {product.name}
                </td>

                <td className="px-4 py-3 text-gray-500">
                  {product.sku}
                </td>

                <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                  {formatQuantity(product.totalBaseQuantity)}
                </td>

                <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">
                  {formatMoney(product.averageBaseUnitCost)}
                </td>

                <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                  {formatMoney(product.totalPurchaseCost)}
                </td>
              </tr>
            ))}
          </tbody>

          <tfoot className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <td
                colSpan={4}
                className="px-4 py-3 text-right font-bold text-gray-900 dark:text-white"
              >
                Combined product purchase total
              </td>

              <td className="px-4 py-3 text-right font-bold text-green-700 dark:text-green-400">
                {formatMoney(combinedTotal)}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="border-t border-gray-200 p-4 dark:border-gray-800">
          <h4 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Batch and receipt breakdown
          </h4>

          <div className="space-y-3">
            {products.map((product) => (
              <details
                key={product.productId}
                className="rounded-xl border border-gray-200 dark:border-gray-800"
              >
                <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {product.name}

                  <span className="ml-2 text-xs font-normal text-gray-500">
                    {product.batches.length} batch line(s)
                  </span>
                </summary>

                <div className="overflow-x-auto border-t border-gray-100 dark:border-gray-800">
                  <table className="w-full min-w-[750px] text-left text-xs">
                    <thead className="bg-gray-50 text-gray-500 dark:bg-gray-900">
                      <tr>
                        <th className="px-3 py-2">Receipt</th>
                        <th className="px-3 py-2">Batch</th>
                        <th className="px-3 py-2">Purchased quantity</th>
                        <th className="px-3 py-2 text-right">Unit price</th>
                        <th className="px-3 py-2 text-right">Line total</th>
                        <th className="px-3 py-2">Expiry</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {product.batches.map((batch) => (
                        <tr key={batch.id}>
                          <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
                            {batch.receiptNumber}
                          </td>

                          <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
                            {batch.batchNumber}
                          </td>

                          <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
                            {formatQuantity(batch.receivedQuantity)}{" "}
                            {batch.purchaseUnit}
                          </td>

                          <td className="px-3 py-2 text-right text-gray-600 dark:text-gray-300">
                            {formatMoney(batch.purchasePrice)}
                          </td>

                          <td className="px-3 py-2 text-right font-semibold text-gray-900 dark:text-white">
                            {formatMoney(batch.lineTotal)}
                          </td>

                          <td className="px-3 py-2 text-gray-600 dark:text-gray-300">
                            {formatDate(batch.expiryDate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ==================================================
// BATCH BREAKDOWN FOR MOBILE PRODUCT CARDS
// ==================================================

function BatchBreakdown({ product }) {
  return (
    <details className="mt-4 rounded-xl border border-gray-200 dark:border-gray-800">
      <summary className="cursor-pointer px-3 py-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
        Batch and receipt breakdown

        <span className="ml-2 text-xs font-normal text-gray-500">
          {product.batches.length} batch line(s)
        </span>
      </summary>

      <div className="space-y-3 border-t border-gray-100 p-3 dark:border-gray-800">
        {product.batches.map((batch) => (
          <div
            key={batch.id}
            className="rounded-lg bg-gray-50 p-3 dark:bg-gray-900"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900 dark:text-white">
                  {batch.batchNumber}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Receipt: {batch.receiptNumber}
                </p>
              </div>

              <Boxes size={16} className="shrink-0 text-gray-400" />
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3">
              <MobileInfo
                label="Purchased quantity"
                value={`${formatQuantity(batch.receivedQuantity)} ${batch.purchaseUnit}`}
              />

              <MobileInfo
                label="Unit price"
                value={formatMoney(batch.purchasePrice)}
              />

              <MobileInfo
                label="Expiry"
                value={formatDate(batch.expiryDate)}
              />

              <MobileInfo
                label="Line total"
                value={formatMoney(batch.lineTotal)}
              />
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}

// ==================================================
// INVOICE DETAILS
// ==================================================

function InvoiceDetails({
  invoice,
  payments,
  paymentSummary,
  isLoadingPayments,
  availableReceipts,
  isDetaching,
  isAttaching,
  isRecordingPayment,
  isFinalizing,
  isVoiding,
  isUpdating,
  onClose,
  onAttach,
  onDetach,
  onRecordPayment,
  onFinalize,
  onVoid,
  onEdit,
  onFetchReceipt,
}) {
  const [showAttach, setShowAttach] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const [receiptDetails, setReceiptDetails] = useState({});
  const [loadingReceiptId, setLoadingReceiptId] = useState(null);
  const [receiptError, setReceiptError] = useState("");

  const [isLoadingAllReceipts, setIsLoadingAllReceipts] =
    useState(false);

  const receipts = getInvoiceReceipts(invoice);

  const paid = getPaidAmount(invoice, paymentSummary);
  const outstanding = getOutstanding(invoice, paymentSummary);

  const paymentStatus = getPaymentStatus(
    invoice,
    paymentSummary
  );

  const isOpen = invoice.status === "OPEN";
  const isFinalized = invoice.status === "FINALIZED";
  const isVoided = invoice.status === "VOIDED";

  const canPay = isFinalized && !isVoided && outstanding > 0;
  const canAttach = isOpen;
  const canEdit = isOpen;
  const canFinalize = isOpen && receipts.length > 0;

  const consolidatedProducts = useMemo(
    () => buildConsolidatedProducts(receipts, receiptDetails),
    [receipts, receiptDetails]
  );

  const loadedReceiptCount = receipts.filter(
    (receipt) => Boolean(receiptDetails[receipt.id])
  ).length;

  const loadReceipt = async (receiptId) => {
    if (receiptDetails[receiptId]) {
      setReceiptDetails((current) => {
        const next = { ...current };
        delete next[receiptId];
        return next;
      });

      return;
    }

    setLoadingReceiptId(receiptId);
    setReceiptError("");

    try {
      const result = await onFetchReceipt(receiptId);

      const detail =
        result?.receipt ??
        result?.data?.receipt ??
        result?.data ??
        result;

      setReceiptDetails((current) => ({
        ...current,
        [receiptId]: detail,
      }));
    } catch (error) {
      setReceiptError(getErrorMessage(error));
    } finally {
      setLoadingReceiptId(null);
    }
  };

  const loadAllReceiptItems = async () => {
    if (isLoadingAllReceipts || receipts.length === 0) {
      return;
    }

    setIsLoadingAllReceipts(true);
    setReceiptError("");

    const errors = [];

    try {
      const results = await Promise.all(
        receipts.map(async (receipt) => {
          if (receiptDetails[receipt.id]) return null;

          try {
            const result = await onFetchReceipt(receipt.id);

            const detail =
              result?.receipt ??
              result?.data?.receipt ??
              result?.data ??
              result;

            return {
              receiptId: receipt.id,
              detail,
            };
          } catch (error) {
            errors.push(
              `${receipt.receiptNumber}: ${getErrorMessage(error)}`
            );

            return null;
          }
        })
      );

      const loaded = results.filter(Boolean);

      if (loaded.length > 0) {
        setReceiptDetails((current) => {
          const next = { ...current };

          loaded.forEach(({ receiptId, detail }) => {
            next[receiptId] = detail;
          });

          return next;
        });
      }

      if (errors.length > 0) {
        setReceiptError(
          `Some receipts could not be loaded: ${errors.join("; ")}`
        );
      }
    } finally {
      setIsLoadingAllReceipts(false);
    }
  };

  return (
    <>
      <div className={modalOverlay}>
        <div className={`${modalPanel} max-w-5xl`}>
          <ModalHeader
            title="Supplier Invoice Details"
            subtitle={invoice.invoiceNumber}
            onClose={onClose}
          />

          <div className="space-y-6 p-5 sm:p-6">
            {/* HEADER DETAILS */}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                  Supplier
                </p>

                <h3 className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                  {invoice.supplierName ??
                    invoice.supplier?.name ??
                    "Unknown supplier"}
                </h3>

                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Supplier reference:{" "}
                  {invoice.supplierInvoiceNumber || "Not provided"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <StatusBadge status={invoice.status} />
                <StatusBadge status={paymentStatus} />
              </div>
            </div>

            {/* INVOICE INFORMATION */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
                <p className="text-xs text-gray-500">
                  Internal invoice number
                </p>

                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  {invoice.invoiceNumber}
                </p>
              </div>

              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-900">
                <p className="text-xs text-gray-500">Created</p>

                <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                  {formatDate(invoice.createdAt)}
                </p>
              </div>
            </div>

            {/* FINANCIAL SUMMARY */}

            <section>
              <div className="mb-3">
                <h3 className="font-bold text-gray-900 dark:text-white">
                  Invoice financial summary
                </h3>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Automatically aggregated from all posted stock
                  receipts attached to this invoice.
                </p>
              </div>

              <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-800">
                {[
                  ["Product purchase total", invoice.productPurchaseTotal],
                  ["VAT", invoice.vatAmount],
                  ["Transportation cost", invoice.transportationCost],
                  ["Other charges", invoice.otherCharges],
                  ["Discount", invoice.discountAmount],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 text-sm last:border-0 dark:border-gray-800"
                  >
                    <span className="text-gray-600 dark:text-gray-400">
                      {label}
                    </span>

                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatMoney(value)}
                    </span>
                  </div>
                ))}

                <div className="flex items-center justify-between gap-3 bg-gray-50 px-4 py-4 dark:bg-gray-900">
                  <span className="font-bold text-gray-900 dark:text-white">
                    Invoice total
                  </span>

                  <span className="text-lg font-bold text-green-700 dark:text-green-400">
                    {formatMoney(invoice.invoiceTotal)}
                  </span>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-xs text-gray-500">Paid amount</p>

                  <p className="mt-1 font-bold text-green-700 dark:text-green-400">
                    {formatMoney(paid)}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-xs text-gray-500">Outstanding</p>

                  <p className="mt-1 font-bold text-orange-600 dark:text-orange-400">
                    {formatMoney(outstanding)}
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 p-3 dark:border-gray-800">
                  <p className="text-xs text-gray-500">Payment count</p>

                  <p className="mt-1 font-bold text-gray-900 dark:text-white">
                    {paymentSummary?.paymentCount ??
                      invoice._count?.payments ??
                      payments.length}
                  </p>
                </div>
              </div>
            </section>

            {/* ATTACHED RECEIPTS */}

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    Attached stock receipts
                  </h3>

                  <p className="mt-1 text-xs text-gray-500">
                    {receipts.length} receipt(s) attached
                  </p>
                </div>

                {canAttach && (
                  <button
                    type="button"
                    className={buttonSecondary}
                    onClick={() => setShowAttach(true)}
                  >
                    <Paperclip size={16} />
                    Attach receipt
                  </button>
                )}
              </div>

              {receipts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
                  <Package
                    className="mx-auto text-gray-400"
                    size={28}
                  />

                  <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                    No stock receipts attached
                  </p>

                  {canAttach && (
                    <p className="mt-1 text-xs text-gray-500">
                      Attach posted receipts from this supplier.
                    </p>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  {receipts.map((receipt) => {
                    const receiptId = receipt.id;
                    const detail = receiptDetails[receiptId];

                    return (
                      <div
                        key={receiptId}
                        className="rounded-xl border border-gray-200 p-3 dark:border-gray-800"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 dark:text-white">
                              {receipt.receiptNumber}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Received: {formatDate(receipt.receivedAt)}
                            </p>

                            <p className="mt-1 text-sm font-semibold text-gray-800 dark:text-gray-200">
                              Product purchase total:{" "}
                              {formatMoney(receipt.productPurchaseTotal)}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                              Receipt invoice total:{" "}
                              {formatMoney(receipt.invoiceTotal)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => loadReceipt(receiptId)}
                              className={`${buttonSecondary} flex-1 sm:flex-none`}
                              disabled={loadingReceiptId === receiptId}
                            >
                              {loadingReceiptId === receiptId ? (
                                <Loader2
                                  size={15}
                                  className="animate-spin"
                                />
                              ) : (
                                <Eye size={15} />
                              )}

                              {detail ? "Hide items" : "View items"}
                            </button>

                            {canAttach && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmation({
                                    type: "detach",
                                    receiptId,
                                  })
                                }
                                className="rounded-xl border border-red-200 p-2.5 text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-500/10"
                                title="Detach receipt"
                                disabled={isDetaching}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </div>
                        </div>

                        {detail && (
                          <div className="mt-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                            <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
                              Receipt items
                            </p>

                            <div className="space-y-2">
                              {(detail.items ?? []).map((item, index) => (
                                <div
                                  key={item.id ?? index}
                                  className="flex flex-col gap-1 rounded-lg bg-gray-50 p-3 sm:flex-row sm:items-center sm:justify-between dark:bg-gray-900"
                                >
                                  <div>
                                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                      {item.productBatch?.product?.name ??
                                        item.productName ??
                                        "Unknown product"}
                                    </p>

                                    <p className="text-xs text-gray-500">
                                      SKU:{" "}
                                      {item.productBatch?.product?.sku ?? "—"}
                                    </p>
                                  </div>

                                  <span className="text-sm text-gray-600 dark:text-gray-400">
                                    {item.receivedQuantity ??
                                      item.quantity ??
                                      "—"}{" "}
                                    {item.purchaseUnit?.name ??
                                      item.unit?.name ??
                                      ""}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {receiptError && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                  {receiptError}
                </p>
              )}
            </section>

            {/* CONSOLIDATED PRODUCT SUMMARY */}

            <section>
              <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">
                    Consolidated product summary
                  </h3>

                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Products combined across all attached stock receipts.
                  </p>
                </div>

                <button
                  type="button"
                  className={buttonSecondary}
                  onClick={loadAllReceiptItems}
                  disabled={
                    isLoadingAllReceipts ||
                    loadedReceiptCount === receipts.length ||
                    receipts.length === 0
                  }
                >
                  {isLoadingAllReceipts ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Package size={15} />
                  )}

                  {isLoadingAllReceipts
                    ? "Loading receipts..."
                    : loadedReceiptCount === receipts.length
                      ? "All products loaded"
                      : "Load all receipt items"}
                </button>
              </div>

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                <span>
                  {loadedReceiptCount} of {receipts.length} receipts loaded
                </span>

                <span>
                  {consolidatedProducts.length} unique product(s)
                </span>
              </div>

              {receipts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
                  <Package
                    size={28}
                    className="mx-auto text-gray-400"
                  />

                  <p className="mt-2 text-sm text-gray-500">
                    Attach stock receipts to see their products here.
                  </p>
                </div>
              ) : consolidatedProducts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
                  <Package
                    size={28}
                    className="mx-auto text-gray-400"
                  />

                  <p className="mt-2 text-sm text-gray-500">
                    Load receipt items to build the consolidated product summary.
                  </p>
                </div>
              ) : (
                <ConsolidatedProducts products={consolidatedProducts} />
              )}
            </section>

            {/* PAYMENT HISTORY */}

            <section>
              <h3 className="mb-3 font-bold text-gray-900 dark:text-white">
                Payment history
              </h3>

              {isLoadingPayments ? (
                <div className="flex items-center gap-2 py-5 text-sm text-gray-500">
                  <Loader2 size={16} className="animate-spin" />
                  Loading payment history...
                </div>
              ) : payments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center dark:border-gray-700">
                  <Wallet
                    className="mx-auto text-gray-400"
                    size={28}
                  />

                  <p className="mt-2 text-sm text-gray-500">
                    No payments recorded yet.
                  </p>
                </div>
              ) : (
                <>
                  {/* MOBILE PAYMENT CARDS */}

                  <div className="space-y-3 md:hidden">
                    {payments.map((payment) => (
                      <div key={payment.id} className={mobileCard}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className={mobileLabel}>Payment amount</p>

                            <p className="mt-1 text-lg font-bold text-green-700 dark:text-green-400">
                              {formatMoney(payment.amount)}
                            </p>
                          </div>

                          <div className="rounded-lg bg-green-50 p-2 text-green-700 dark:bg-green-500/10 dark:text-green-400">
                            <Wallet size={17} />
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-4">
                          <MobileInfo
                            label="Date"
                            value={formatDate(payment.paidAt)}
                            icon={CalendarDays}
                          />

                          <MobileInfo
                            label="Method"
                            value={payment.method?.replaceAll("_", " ")}
                            icon={CreditCard}
                          />

                          <div className="col-span-2">
                            <MobileInfo
                              label="Reference"
                              value={payment.referenceNumber || "—"}
                              icon={Hash}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* DESKTOP PAYMENT TABLE */}

                  <div className="hidden overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800 md:block">
                    <table className="w-full min-w-[600px] text-left text-sm">
                      <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3">Reference</th>
                          <th className="px-4 py-3 text-right">Amount</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                        {payments.map((payment) => (
                          <tr key={payment.id}>
                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                              {formatDate(payment.paidAt)}
                            </td>

                            <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                              {payment.method?.replaceAll("_", " ")}
                            </td>

                            <td className="px-4 py-3 text-gray-500">
                              {payment.referenceNumber || "—"}
                            </td>

                            <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                              {formatMoney(payment.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {/* LEGACY NOTES */}

            {invoice.notes && (
              <section className="rounded-xl bg-gray-50 p-4 dark:bg-gray-900">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                  Invoice notes and history
                </h3>

                <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
                  {invoice.notes}
                </p>
              </section>
            )}

            {/* ACTIONS */}

            <div className="flex flex-col gap-3 border-t border-gray-200 pt-5 dark:border-gray-800">
              {isVoided && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  This invoice has been voided and cannot receive payments.
                </div>
              )}

              {isOpen && (
                <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                  This invoice is still open. Finalize it before recording supplier payments.
                </div>
              )}

              {isFinalized && (
                <div className="rounded-xl bg-green-50 p-3 text-sm text-green-700 dark:bg-green-500/10 dark:text-green-300">
                  This invoice is finalized. You can still record payments against its outstanding balance.
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2">
                {canEdit && (
                  <button
                    type="button"
                    className={buttonSecondary}
                    onClick={onEdit}
                    disabled={isUpdating}
                  >
                    <Pencil size={16} />
                    Edit invoice
                  </button>
                )}

                {canPay && (
                  <button
                    type="button"
                    className={buttonPrimary}
                    onClick={() => setShowPayment(true)}
                  >
                    <CreditCard size={16} />
                    Record payment
                  </button>
                )}

                {canFinalize && (
                  <button
                    type="button"
                    className={buttonPrimary}
                    onClick={() =>
                      setConfirmation({ type: "finalize" })
                    }
                    disabled={isFinalizing}
                  >
                    <CheckCircle2 size={16} />
                    Finalize invoice
                  </button>
                )}

                {isOpen && (
                  <button
                    type="button"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 dark:border-red-900 dark:hover:bg-red-500/10"
                    onClick={() =>
                      setConfirmation({ type: "void" })
                    }
                    disabled={isVoiding}
                  >
                    <Ban size={16} />
                    Void invoice
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {showAttach && (
        <AttachReceiptsDialog
          receipts={availableReceipts}
          isAttaching={isAttaching}
          onAttach={onAttach}
          onClose={() => setShowAttach(false)}
        />
      )}

      {showPayment && (
        <PaymentDialog
          outstanding={outstanding}
          isSaving={isRecordingPayment}
          onSubmit={onRecordPayment}
          onClose={() => setShowPayment(false)}
        />
      )}

      {confirmation && (
        <ConfirmationDialog
          title={
            confirmation.type === "detach"
              ? "Detach stock receipt?"
              : confirmation.type === "finalize"
                ? "Finalize supplier invoice?"
                : "Void supplier invoice?"
          }
          description={
            confirmation.type === "detach"
              ? "This will remove the selected stock receipt from this invoice. The receipt itself and its inventory records will not be deleted."
              : confirmation.type === "finalize"
                ? "After finalization, you will no longer be able to attach or detach stock receipts or edit the invoice. You can still record payments."
                : "This will void the supplier invoice. The backend will reject this action if the invoice still has attached receipts or recorded payments."
          }
          confirmLabel={
            confirmation.type === "detach"
              ? "Detach receipt"
              : confirmation.type === "finalize"
                ? "Finalize invoice"
                : "Void invoice"
          }
          danger={confirmation.type === "void"}
          isSaving={
            confirmation.type === "detach"
              ? isDetaching
              : confirmation.type === "finalize"
                ? isFinalizing
                : isVoiding
          }
          onClose={() => setConfirmation(null)}
          onConfirm={async (reason) => {
            if (confirmation.type === "detach") {
              await onDetach(confirmation.receiptId);
            }

            if (confirmation.type === "finalize") {
              await onFinalize();
            }

            if (confirmation.type === "void") {
              await onVoid(reason);
            }
          }}
        />
      )}
    </>
  );
}

// ==================================================
// MAIN MANAGEMENT PAGE
// ==================================================

export default function SupplierInvoiceManagement({
  invoices = [],
  pagination,
  filters,
  suppliers = [],
  availableReceipts = [],
  selectedInvoice,
  payments = [],
  paymentSummary,
  isLoading = false,
  isLoadingDetails = false,
  isLoadingPayments = false,
  isError = false,
  error,
  isCreating = false,
  isUpdating = false,
  isAttaching = false,
  isDetaching = false,
  isRecordingPayment = false,
  isFinalizing = false,
  isVoiding = false,
  onFiltersChange,
  onCreateInvoice,
  onUpdateInvoice,
  onOpenInvoice,
  onCloseInvoice,
  onAttachReceipt,
  onDetachReceipt,
  onRecordPayment,
  onFinalizeInvoice,
  onVoidInvoice,
  onFetchReceipt,
  onRetry,
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);

  const [searchValue, setSearchValue] = useState(
    filters?.search ?? ""
  );

  const totalInvoices =
    pagination?.total ??
    pagination?.totalItems ??
    invoices.length;

  const totalPages =
    pagination?.totalPages ??
    Math.max(
      1,
      Math.ceil(totalInvoices / (filters?.limit ?? 20))
    );

  const currentPage =
    pagination?.page ??
    pagination?.currentPage ??
    filters?.page ??
    1;

  const supplierOptions = useMemo(
    () => [
      { value: "", label: "All suppliers" },
      ...getSupplierOptions(suppliers),
    ],
    [suppliers]
  );

  const summary = useMemo(() => {
    return invoices.reduce(
      (acc, invoice) => {
        acc.total += 1;

        if (invoice.status === "OPEN") acc.open += 1;
        if (invoice.status === "FINALIZED") acc.finalized += 1;
        if (invoice.status === "VOIDED") acc.voided += 1;

        acc.invoiceValue += Number(invoice.invoiceTotal ?? 0);

        return acc;
      },
      {
        total: 0,
        open: 0,
        finalized: 0,
        voided: 0,
        invoiceValue: 0,
      }
    );
  }, [invoices]);

  const handleSearch = (event) => {
    const value = event.target.value;

    setSearchValue(value);

    onFiltersChange?.({
      search: value,
      page: 1,
    });
  };

  const handleFilter = (field, value) => {
    onFiltersChange?.({
      [field]: value,
      page: 1,
    });
  };

  const handleCreate = async (data) => {
    await onCreateInvoice(data);
    setShowCreate(false);
  };

  const handleUpdate = async (data) => {
    if (!editingInvoice) return;

    await onUpdateInvoice(editingInvoice.id, data);
    setEditingInvoice(null);
  };

  const selectedInvoiceId = selectedInvoice?.id;

  return (
    <div className="space-y-6">
      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-green-50 p-2.5 text-green-700 dark:bg-green-500/10 dark:text-green-400">
              <Receipt size={22} />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Supplier Invoices
              </h1>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Manage supplier invoices, stock receipts, and payments.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          className={buttonPrimary}
          onClick={() => setShowCreate(true)}
        >
          <Plus size={18} />
          Create invoice
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Invoices loaded"
          value={summary.total}
          icon={FileText}
          description={`${totalInvoices} total records`}
        />

        <SummaryCard
          title="Open invoices"
          value={summary.open}
          icon={AlertCircle}
          description="Invoices awaiting finalization"
        />

        <SummaryCard
          title="Finalized invoices"
          value={summary.finalized}
          icon={CheckCircle2}
          description="Locked invoice receipts"
        />

        <SummaryCard
          title="Loaded invoice value"
          value={formatMoney(summary.invoiceValue)}
          icon={Wallet}
          description="Value of invoices on this page"
        />
      </div>

      {/* FILTERS */}

      <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(220px,1fr)_180px_220px_auto]">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              className={`${inputClass} pl-10`}
              value={searchValue}
              onChange={handleSearch}
              placeholder="Search invoice number or supplier..."
            />
          </div>

          <Select
            options={STATUS_OPTIONS}
            value={getSelectedOption(
              STATUS_OPTIONS,
              filters?.status ?? ""
            )}
            onChange={(option) =>
              handleFilter("status", option?.value ?? "")
            }
            placeholder="Filter by status"
            isClearable={false}
          />

          <Select
            options={supplierOptions}
            value={getSelectedOption(
              supplierOptions,
              filters?.supplierId ?? ""
            )}
            onChange={(option) =>
              handleFilter("supplierId", option?.value ?? "")
            }
            placeholder="Filter by supplier"
            isClearable={false}
          />

          <button
            type="button"
            className={buttonSecondary}
            onClick={onRetry}
            disabled={isLoading}
          >
            <RefreshCw
              size={16}
              className={isLoading ? "animate-spin" : ""}
            />

            Refresh
          </button>
        </div>
      </div>

      {/* INVOICE RECORDS */}

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <div>
            <h2 className="font-bold text-gray-900 dark:text-white">
              Invoice records
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              Review supplier invoices and payment status.
            </p>
          </div>

          <span className="text-sm text-gray-500">
            {totalInvoices} invoice(s)
          </span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-16">
            <Loader2
              size={28}
              className="animate-spin text-green-600"
            />

            <p className="text-sm text-gray-500">
              Loading supplier invoices...
            </p>
          </div>
        ) : isError ? (
          <div className="px-5 py-14 text-center">
            <AlertCircle
              size={32}
              className="mx-auto text-red-500"
            />

            <p className="mt-3 font-semibold text-gray-900 dark:text-white">
              Could not load supplier invoices
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {getErrorMessage(error)}
            </p>

            <button
              type="button"
              className={`${buttonPrimary} mt-4`}
              onClick={onRetry}
            >
              <RefreshCw size={16} />
              Try again
            </button>
          </div>
        ) : invoices.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <FileText
              size={36}
              className="mx-auto text-gray-400"
            />

            <h3 className="mt-3 font-semibold text-gray-900 dark:text-white">
              No supplier invoices found
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Create an invoice to start attaching stock receipts and recording payments.
            </p>

            <button
              type="button"
              className={`${buttonPrimary} mt-4`}
              onClick={() => setShowCreate(true)}
            >
              <Plus size={17} />
              Create invoice
            </button>
          </div>
        ) : (
          <>
            {/* MOBILE INVOICE CARDS */}

            <div className="space-y-3 p-3 sm:p-4 md:hidden">
              {invoices.map((invoice) => (
                <div key={invoice.id} className={mobileCard}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-all font-semibold text-gray-900 dark:text-white">
                        {invoice.invoiceNumber}
                      </p>

                      <p className="mt-1 break-words text-xs text-gray-500">
                        {invoice.supplierInvoiceNumber ||
                          "No supplier reference"}
                      </p>
                    </div>

                    <StatusBadge status={invoice.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <MobileInfo
                      label="Supplier"
                      value={
                        invoice.supplierName ??
                        invoice.supplier?.name ??
                        "—"
                      }
                    />

                    <MobileInfo
                      label="Created"
                      value={formatDate(invoice.createdAt)}
                      icon={CalendarDays}
                    />
                  </div>

                  <div className={`${mobileDivider} mt-4 pt-3`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className={mobileLabel}>Invoice total</p>

                        <p className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                          {formatMoney(invoice.invoiceTotal)}
                        </p>
                      </div>

                      <button
                        type="button"
                        className={buttonSecondary}
                        onClick={() => onOpenInvoice(invoice.id)}
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* DESKTOP INVOICE TABLE */}

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-950">
                  <tr>
                    <th className="px-5 py-4">Invoice</th>
                    <th className="px-5 py-4">Supplier</th>
                    <th className="px-5 py-4">Created</th>
                    <th className="px-5 py-4 text-right">Total</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {invoices.map((invoice) => (
                    <tr
                      key={invoice.id}
                      className="transition hover:bg-gray-50 dark:hover:bg-gray-800/50"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-gray-900 dark:text-white">
                          {invoice.invoiceNumber}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          {invoice.supplierInvoiceNumber ||
                            "No supplier reference"}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-medium text-gray-700 dark:text-gray-300">
                        {invoice.supplierName ??
                          invoice.supplier?.name ??
                          "—"}
                      </td>

                      <td className="px-5 py-4 text-gray-600 dark:text-gray-400">
                        {formatDate(invoice.createdAt)}
                      </td>

                      <td className="px-5 py-4 text-right font-semibold text-gray-900 dark:text-white">
                        {formatMoney(invoice.invoiceTotal)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={invoice.status} />
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          className={buttonSecondary}
                          onClick={() => onOpenInvoice(invoice.id)}
                        >
                          <Eye size={15} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}

            <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                Page {currentPage} of {totalPages}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className={buttonSecondary}
                  disabled={currentPage <= 1 || isLoading}
                  onClick={() =>
                    onFiltersChange?.({
                      page: currentPage - 1,
                    })
                  }
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  type="button"
                  className={buttonSecondary}
                  disabled={
                    currentPage >= totalPages || isLoading
                  }
                  onClick={() =>
                    onFiltersChange?.({
                      page: currentPage + 1,
                    })
                  }
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* CREATE MODAL */}

      {showCreate && (
        <InvoiceForm
          suppliers={suppliers}
          isSaving={isCreating}
          onClose={() => setShowCreate(false)}
          onSubmit={handleCreate}
        />
      )}

      {/* EDIT MODAL */}

      {editingInvoice && (
        <InvoiceForm
          suppliers={suppliers}
          initialData={editingInvoice}
          isSaving={isUpdating}
          onClose={() => setEditingInvoice(null)}
          onSubmit={handleUpdate}
        />
      )}

      {/* DETAILS MODAL */}

      {selectedInvoiceId &&
        (isLoadingDetails || !selectedInvoice ? (
          <div className={modalOverlay}>
            <div className={`${modalPanel} max-w-md p-10 text-center`}>
              <Loader2
                size={30}
                className="mx-auto animate-spin text-green-600"
              />

              <p className="mt-3 text-sm text-gray-500">
                Loading invoice details...
              </p>

              <button
                type="button"
                className={`${buttonSecondary} mt-5`}
                onClick={onCloseInvoice}
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <InvoiceDetails
            key={selectedInvoice.id}
            invoice={selectedInvoice}
            payments={payments}
            paymentSummary={paymentSummary}
            isLoadingPayments={isLoadingPayments}
            availableReceipts={availableReceipts.filter(
              (receipt) =>
                receipt.supplierId === selectedInvoice.supplierId
            )}
            isDetaching={isDetaching}
            isAttaching={isAttaching}
            isRecordingPayment={isRecordingPayment}
            isFinalizing={isFinalizing}
            isVoiding={isVoiding}
            isUpdating={isUpdating}
            onClose={onCloseInvoice}
            onAttach={onAttachReceipt}
            onDetach={onDetachReceipt}
            onRecordPayment={onRecordPayment}
            onFinalize={onFinalizeInvoice}
            onVoid={onVoidInvoice}
            onEdit={() => setEditingInvoice(selectedInvoice)}
            onFetchReceipt={onFetchReceipt}
          />
        ))}
    </div>
  );
}