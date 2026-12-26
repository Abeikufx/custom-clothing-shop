export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="animate-pulse overflow-hidden rounded-2xl bg-white">
          <div className="h-64 bg-[#c5e4f6]" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-3/4 rounded bg-[#d6ebf8]" />
            <div className="h-4 w-1/3 rounded bg-[#d6ebf8]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="mx-auto max-w-5xl animate-pulse px-4 py-10" role="status" aria-label={label}>
      <div className="h-8 w-48 rounded bg-[#c5e4f6]" />
      <div className="mt-6 h-40 rounded-3xl bg-[#d6ebf8]" />
      <div className="mt-4 h-40 rounded-3xl bg-[#d6ebf8]" />
    </div>
  );
}
