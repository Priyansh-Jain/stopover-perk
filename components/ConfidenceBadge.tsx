interface ConfidenceBadgeProps {
  confidence: 'high' | 'medium' | 'low';
}

const CONFIG = {
  high: { dot: 'bg-emerald-500', label: 'High confidence' },
  medium: { dot: 'bg-amber-500', label: 'Medium confidence' },
  low: { dot: 'bg-rose-500', label: 'Limited data' },
} as const;

export default function ConfidenceBadge({ confidence }: ConfidenceBadgeProps) {
  const { dot, label } = CONFIG[confidence];
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-inset ring-slate-200/70">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
