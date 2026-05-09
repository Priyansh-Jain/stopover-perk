export default function LoadingSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200/60 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_32px_-16px_rgba(15,23,42,0.08)]">
      <div className="p-6 sm:p-8">
        <div className="animate-pulse space-y-10">
          {/* Airport header */}
          <div className="flex items-center gap-4">
            <div className="h-[52px] w-[52px] rounded-xl bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-7 w-3/5 rounded-lg bg-slate-200" />
              <div className="h-3.5 w-2/5 rounded bg-slate-200/80" />
              <div className="h-6 w-[120px] rounded-full bg-slate-200" />
            </div>
          </div>

          {/* Overview */}
          <div className="space-y-3">
            <div className="h-2.5 w-16 rounded bg-slate-200" />
            <div className="space-y-2">
              <div className="h-4 w-full rounded-lg bg-slate-200/80" />
              <div className="h-4 w-5/6 rounded-lg bg-slate-200/80" />
              <div className="h-4 w-4/6 rounded-lg bg-slate-200/80" />
            </div>
          </div>

          {/* Quick tips */}
          <div className="space-y-3">
            <div className="h-2.5 w-16 rounded bg-slate-200" />
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="h-2 w-2 shrink-0 rounded-full bg-slate-200" />
                  <div
                    className="h-4 rounded-lg bg-slate-200/80"
                    style={{ width: `${80 - i * 8}%` }}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Category grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 rounded-xl bg-slate-100 ring-1 ring-inset ring-slate-200/60 p-4"
              >
                <div className="h-8 w-8 rounded-lg bg-slate-200" />
                <div className="mt-3 h-3.5 w-1/2 rounded bg-slate-200/80" />
                <div className="mt-2 h-3 w-3/4 rounded bg-slate-200/80" />
              </div>
            ))}
          </div>

          {/* Visa */}
          <div className="space-y-3">
            <div className="h-2.5 w-16 rounded bg-slate-200" />
            <div className="space-y-2">
              <div className="h-4 w-full rounded-lg bg-slate-200/80" />
              <div className="h-4 w-3/4 rounded-lg bg-slate-200/80" />
            </div>
          </div>

          {/* Best Advice */}
          <div className="h-28 rounded-2xl bg-slate-200/80" />
        </div>
      </div>
    </div>
  );
}
