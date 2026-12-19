const STYLES = {
  // Service statuses
  Healthy: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  Degraded: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  Down: 'bg-red-500/10 text-red-400 border-red-500/25',
  Unknown: 'bg-neutral-500/10 text-neutral-400 border-white/10',

  // Deployment statuses
  Pending: 'bg-neutral-500/10 text-neutral-300 border-white/12',
  Running: 'bg-white/[0.08] text-white border-white/20',
  Successful: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  Failed: 'bg-red-500/10 text-red-400 border-red-500/25',
  'Rolled Back': 'bg-neutral-500/10 text-neutral-300 border-white/15',

  // Incident severities
  Critical: 'bg-red-500/12 text-red-400 border-red-500/30',
  High: 'bg-orange-500/12 text-orange-400 border-orange-500/25',
  Medium: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  Low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',

  // Incident statuses
  Open: 'bg-white/[0.08] text-white border-white/20',
  Investigating: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  Identified: 'bg-neutral-500/12 text-neutral-200 border-white/15',
  Resolved: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  Closed: 'bg-neutral-500/10 text-neutral-400 border-white/10',

  // Event levels
  INFO: 'bg-neutral-500/10 text-neutral-300 border-white/12',
  WARN: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  ERROR: 'bg-red-500/12 text-red-400 border-red-500/30',
  DEBUG: 'bg-neutral-500/10 text-neutral-500 border-white/10',

  // Environments
  Production: 'bg-white/[0.06] text-neutral-200 border-white/15',
  Staging: 'bg-white/[0.04] text-neutral-300 border-white/12',
  Development: 'bg-white/[0.03] text-neutral-400 border-white/10',

  // Roles
  Admin: 'bg-white/[0.07] text-neutral-100 border-white/15',
  Engineer: 'bg-white/[0.04] text-neutral-300 border-white/12',
  Viewer: 'bg-white/[0.03] text-neutral-400 border-white/10',
};

const DOTS = {
  Healthy: 'bg-emerald-400',
  Degraded: 'bg-amber-400',
  Down: 'bg-red-400',
  Unknown: 'bg-neutral-400',
  Running: 'bg-white animate-pulse',
  Successful: 'bg-emerald-400',
  Failed: 'bg-red-400',
  Critical: 'bg-red-400',
  Open: 'bg-white',
  Investigating: 'bg-amber-400 animate-pulse',
  Resolved: 'bg-emerald-400',
};

export function StatusBadge({ value, showDot = false, className = '' }) {
  if (!value) return null;
  const style = STYLES[value] || 'bg-neutral-500/10 text-neutral-300 border-white/12';
  const dot = DOTS[value];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 ${style} ${className}`}
    >
      {showDot && dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
      {value}
    </span>
  );
}
