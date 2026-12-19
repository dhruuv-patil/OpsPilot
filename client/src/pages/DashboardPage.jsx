import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Sparkles, AlertCircle, Activity } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { DemoBanner } from '../components/common/DemoBanner';
import { Skeleton } from '../components/common/Skeleton';
import { EmptyState } from '../components/common/EmptyState';
import { MetricsCharts } from '../components/dashboard/MetricsCharts';
import { formatRelativeTime } from '../utils/format';

function ReliabilityRing({ percent = 0 }) {
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = circumference - (clamped / 100) * circumference;
  const stroke = clamped >= 80 ? '#22C55E' : clamped >= 50 ? '#F59E0B' : '#EF4444';

  return (
    <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
      <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96">
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="7"
        />
        <circle
          cx="48"
          cy="48"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 400ms ease' }}
        />
      </svg>
      <div className="absolute text-center leading-none">
        <span className="block text-lg font-semibold text-white tabular-nums">
          {clamped.toFixed(0)}%
        </span>
        <span className="mt-1 block text-[9px] uppercase tracking-widest text-neutral-500">
          Healthy
        </span>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { user, canWrite } = useAuth();
  const { environment } = useEnvironment();

  const [overview, setOverview] = useState(null);
  const [metrics, setMetrics] = useState({ series: [], disclaimer: '' });
  const [range, setRange] = useState('24h');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const envParam = environment !== 'All' ? { environment } : {};
      const [ovRes, mtRes] = await Promise.all([
        api.get('/dashboard/overview', { params: envParam }),
        api.get('/dashboard/metrics', { params: { ...envParam, range } }),
      ]);
      setOverview(ovRes.data.data);
      setMetrics(mtRes.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [environment, range]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleGenerateMetrics = async () => {
    setGenerating(true);
    try {
      const { data } = await api.post('/dashboard/metrics/demo');
      toast.success(`Generated ${data.data.generated} simulated snapshots`);
      await loadData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const kpis = overview?.kpis || {
    totalServices: 0,
    healthyServices: 0,
    degradedServices: 0,
    downServices: 0,
    activeIncidents: 0,
    totalDeployments: 0,
  };

  const healthyPct =
    kpis.totalServices > 0 ? (kpis.healthyServices / kpis.totalServices) * 100 : 0;
  const healthLabel =
    kpis.totalServices === 0
      ? 'No services'
      : healthyPct >= 80
      ? 'Operational'
      : healthyPct >= 50
      ? 'Needs attention'
      : 'At risk';

  const kpiCells = [
    { label: 'Total services', value: kpis.totalServices, dot: 'bg-neutral-500', note: 'Registered apps' },
    { label: 'Healthy', value: kpis.healthyServices, dot: 'bg-emerald-500', note: 'Reporting normal' },
    { label: 'Degraded', value: kpis.degradedServices, dot: 'bg-amber-500', note: 'Partial impact' },
    { label: 'Down', value: kpis.downServices, dot: 'bg-red-500', note: 'Unavailable' },
    {
      label: 'Active incidents',
      value: kpis.activeIncidents,
      dot: kpis.activeIncidents > 0 ? 'bg-amber-500' : 'bg-emerald-500',
      note: 'Open / investigating',
    },
    { label: 'Deployments', value: kpis.totalDeployments, dot: 'bg-neutral-300', note: 'Simulated records' },
  ];

  return (
    <div className="space-y-6">
      {/* Control-plane header matching reference Overview */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-500">
            <Activity className="h-3 w-3" />
            Operations control plane
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Overview</h1>
          <p className="mt-1 text-sm text-neutral-400">
            Welcome back, {user?.name?.split(' ')[0] || 'Operator'} — monitoring{' '}
            {environment === 'All' ? 'all environments' : `${environment}`} from persisted records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented range selector (white active pill) */}
          <div className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#0A0A0A] p-0.5">
            {[
              { value: '6h', label: '6h' },
              { value: '12h', label: '12h' },
              { value: '24h', label: '24h' },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRange(opt.value)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  range === opt.value
                    ? 'bg-white text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {canWrite && (
            <Link to="/services">
              <Button size="sm">
                <Plus className="h-3.5 w-3.5" />
                Register service
              </Button>
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      {/* Unified hairline KPI strip */}
      <div className="ops-card overflow-hidden">
        {loading && !overview ? (
          <div className="grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="p-5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-3 h-7 w-12" />
                <Skeleton className="mt-2 h-2.5 w-24" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 divide-y divide-white/[0.07] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
            {kpiCells.map((cell) => (
              <div key={cell.label} className="p-5">
                <p className="text-[11px] font-medium text-neutral-400">{cell.label}</p>
                <p className="mt-2.5 text-2xl font-semibold tracking-tight text-white tabular-nums">
                  {cell.value}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-neutral-500">
                  <span className={`h-1.5 w-1.5 rounded-full ${cell.dot}`} />
                  {cell.note}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Service health ring + Attention required */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Reliability / Service health ring */}
        <div className="ops-card p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-sm font-medium text-white">Service reliability</h2>
              <p className="mt-0.5 text-[11px] text-neutral-500">Current catalog health signal</p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-5">
            <ReliabilityRing percent={healthyPct} />
            <div>
              <p className="text-sm font-semibold text-white">{healthLabel}</p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                {kpis.healthyServices} of {kpis.totalServices} services reporting healthy status.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-white/[0.07] pt-4 text-xs">
            {[
              { label: 'Healthy', value: kpis.healthyServices, dot: 'bg-emerald-500' },
              { label: 'Degraded', value: kpis.degradedServices, dot: 'bg-amber-500' },
              { label: 'Down', value: kpis.downServices, dot: 'bg-red-500' },
              { label: 'Open incidents', value: kpis.activeIncidents, dot: 'bg-amber-500' },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-neutral-400">
                  <span className={`h-1.5 w-1.5 rounded-full ${row.dot}`} />
                  {row.label}
                </span>
                <span className="font-medium text-white tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Attention required + Services list */}
        <div className="ops-card flex flex-col lg:col-span-2">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div>
              <h2 className="text-sm font-medium text-white">Attention required</h2>
              <p className="text-[11px] text-neutral-500">Recent incidents and service alerts</p>
            </div>
            <Link
              to="/incidents"
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06] flex-1">
            {!overview?.recentIncidents?.length ? (
              <p className="px-5 py-10 text-center text-xs text-neutral-500">
                No incidents recorded for this environment.
              </p>
            ) : (
              overview.recentIncidents.slice(0, 5).map((inc) => (
                <Link
                  key={inc._id}
                  to={`/incidents/${inc._id}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-white/[0.025]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-neutral-400">
                      <AlertCircle className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-neutral-100">{inc.title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-neutral-500">
                        {inc.serviceId?.name || 'Service'} · {inc.assignedTo?.name || 'Unassigned'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <StatusBadge value={inc.severity} />
                    <StatusBadge value={inc.status} showDot />
                    <span className="hidden text-[11px] text-neutral-500 tabular-nums sm:inline">
                      {formatRelativeTime(inc.createdAt)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Simulated telemetry notice */}
      <DemoBanner
        label="Simulated Telemetry"
        message={
          metrics.disclaimer ||
          'CPU, memory, latency, and availability series are demo snapshots persisted in MongoDB. They do not represent live cloud infrastructure agents.'
        }
      />

      {/* Charts */}
      {loading && !metrics.series.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ops-card p-5">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-4 h-48 w-full" />
            </div>
          ))}
        </div>
      ) : metrics.series.length > 0 ? (
        <MetricsCharts series={metrics.series} />
      ) : (
        <EmptyState
          icon={Sparkles}
          title="No telemetry snapshots yet"
          description="Generate explicitly labeled simulated demo metrics to populate the utilization and availability charts."
          action={
            canWrite && (
              <Button size="sm" onClick={handleGenerateMetrics} loading={generating}>
                Generate demo telemetry
              </Button>
            )
          }
        />
      )}

      {/* Recent deployments + Recent events */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="ops-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-medium text-white">Recent deployments</h2>
              <span className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-neutral-400">
                Simulated
              </span>
            </div>
            <Link
              to="/deployments"
              className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {!overview?.recentDeployments?.length ? (
              <p className="px-5 py-8 text-center text-xs text-neutral-500">
                No deployments recorded yet.
              </p>
            ) : (
              overview.recentDeployments.map((dep) => (
                <div key={dep._id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-neutral-100">
                        {dep.serviceId?.name || 'Service'}
                      </span>
                      <span className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
                        {dep.version}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-neutral-500">
                      {dep.environment} · {dep.triggeredBy?.name || 'System'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    <StatusBadge value={dep.status} showDot />
                    <span className="text-[11px] text-neutral-500 tabular-nums">
                      {formatRelativeTime(dep.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="ops-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
            <h2 className="text-sm font-medium text-white">Recent logs</h2>
            <Link
              to="/events"
              className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white"
            >
              Explorer <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {!overview?.recentEvents?.length ? (
              <p className="px-5 py-8 text-center text-xs text-neutral-500">
                No events ingested yet.
              </p>
            ) : (
              overview.recentEvents.slice(0, 6).map((ev) => (
                <div key={ev._id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-11 shrink-0 font-mono text-[10px] font-semibold ${
                          ev.level === 'ERROR'
                            ? 'text-red-400'
                            : ev.level === 'WARN'
                            ? 'text-amber-400'
                            : ev.level === 'DEBUG'
                            ? 'text-neutral-500'
                            : 'text-neutral-300'
                        }`}
                      >
                        {ev.level}
                      </span>
                      <p className="truncate text-xs text-neutral-200">{ev.message}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-neutral-500 tabular-nums">
                      {formatRelativeTime(ev.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 pl-[54px] text-[11px] text-neutral-500">
                    {ev.serviceId?.name || 'Service'}
                    {ev.dataSource === 'simulated-demo' ? ' · demo' : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
