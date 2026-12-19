export function KpiCard({ label, value, hint, icon: Icon, tone = 'default' }) {
  const tones = {
    default: 'text-neutral-200 bg-white/[0.06] border-white/10',
    success: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    warning: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    danger: 'text-red-400 bg-red-500/10 border-red-500/20',
    info: 'text-neutral-200 bg-white/[0.06] border-white/15',
  };

  return (
    <div className="ops-card flex flex-col justify-between p-4 transition-colors hover:border-line-strong">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-ink-secondary">{label}</span>
        {Icon && (
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
              tones[tone] || tones.default
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight text-ink-primary tabular-nums">
          {value ?? 0}
        </span>
      </div>
      {hint && <p className="mt-1 text-[11px] text-ink-muted">{hint}</p>}
    </div>
  );
}
