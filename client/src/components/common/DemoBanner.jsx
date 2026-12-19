import { Info } from 'lucide-react';

export function DemoBanner({ label = 'Simulated data', message }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-white/[0.08] bg-white/[0.02] px-3.5 py-2.5 text-xs text-neutral-400">
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-500" />
      <p className="leading-relaxed">
        <span className="font-medium text-neutral-200">{label}:</span> {message}
      </p>
    </div>
  );
}
