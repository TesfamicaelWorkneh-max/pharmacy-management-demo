
export default function LoadingSkeleton({
  rows = 5,
  className = "",
}) {
  return (
    <div className={`animate-pulse space-y-3 ${className}`}>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 rounded-xl bg-gray-100 dark:bg-gray-800"
        />
      ))}
    </div>
  );
}
