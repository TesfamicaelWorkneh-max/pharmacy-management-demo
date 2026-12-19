import LoadingSpinner from "./LoadingSpinner";

export default function LoadingState({
  message = "Loading...",
  fullPage = false,
  logoUrl = null,
}) {
  return (
    <div
      className={`flex items-center justify-center gap-4 ${
        fullPage
          ? "fixed inset-0 z-[9999] min-h-screen bg-slate-50 dark:bg-slate-950"
          : "min-h-[220px]"
      }`}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="flex h-16 w-16 items-center justify-center">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt="Pharmacy logo"
              className="h-14 w-14 object-contain"
            />
          ) : (
            <LoadingSpinner
              size="lg"
              className="text-emerald-700 dark:text-emerald-400"
            />
          )}
        </div>

        <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {message}
        </p>
      </div>
    </div>
  );
}