
import LoadingSpinner from "./LoadingSpinner";

export default function LoadingState({
  message = "Loading...",
  fullPage = false,
}) {
  return (
    <div
      className={`flex items-center justify-center gap-3 ${
        fullPage ? "min-h-[70vh]" : "min-h-[220px]"
      }`}
    >
      <LoadingSpinner size="lg" className="text-green-700 dark:text-green-400" />
      <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
        {message}
      </p>
    </div>
  );
}
