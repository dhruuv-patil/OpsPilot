import { useState, useEffect, useCallback, Fragment } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Plus, Terminal, ChevronDown, ChevronRight, FileText, Shield } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { TableSkeleton } from '../components/common/Skeleton';
import { IngestEventModal } from '../components/events/IngestEventModal';
import { EVENT_LEVELS, formatDateTime, formatRelativeTime } from '../utils/format';

const LEVEL_COLORS = {
  ERROR: 'text-red-400',
  WARN: 'text-amber-400',
  INFO: 'text-neutral-300',
  DEBUG: 'text-neutral-500',
};

export function EventsPage() {
  const { canWrite } = useAuth();
  const { environment } = useEnvironment();
  const [searchParams] = useSearchParams();

  const [events, setEvents] = useState([]);
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [levelFilter, setLevelFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [rangeFilter, setRangeFilter] = useState('7d');
  const [sourceFilter, setSourceFilter] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [ingestOpen, setIngestOpen] = useState(false);
  const [ingesting, setIngesting] = useState(false);

  useEffect(() => {
    const q = searchParams.get('search');
    if (q !== null && q !== search) {
      setSearch(q);
      setPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 20 };
      if (environment !== 'All') params.environment = environment;
      if (levelFilter) params.level = levelFilter;
      if (serviceFilter) params.serviceId = serviceFilter;
      if (rangeFilter) params.range = rangeFilter;
      if (sourceFilter) params.dataSource = sourceFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/events', { params });
      setEvents(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [environment, levelFilter, serviceFilter, rangeFilter, sourceFilter, search, page]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    api
      .get('/services', { params: { limit: 100 } })
      .then((res) => setServices(res.data.data || []))
      .catch(() => {});
  }, []);

  const handleIngest = async (payload) => {
    setIngesting(true);
    try {
      await api.post('/events/ingest', payload);
      toast.success('Event ingested');
      setIngestOpen(false);
      loadEvents();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setIngesting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Observability"
        title="Logs"
        description="Everything this workspace has recorded — ingested events, service logs, and audit history."
        actions={
          canWrite && (
            <Button size="sm" onClick={() => setIngestOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Ingest event
            </Button>
          )
        }
      />

      {/* Segmented switcher: Event logs | Audit trail */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#0A0A0A] p-0.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-medium text-neutral-950">
            <FileText className="h-3 w-3" />
            Event logs
          </span>
          {canWrite && (
            <Link
              to="/audit-logs"
              className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
            >
              <Shield className="h-3 w-3" />
              Audit trail
            </Link>
          )}
        </div>

        {/* White active level pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {['', ...EVENT_LEVELS].map((lvl) => {
            const active = levelFilter === lvl;
            const count = lvl && meta?.countsByLevel ? meta.countsByLevel[lvl] : null;
            return (
              <button
                key={lvl || 'ALL'}
                type="button"
                onClick={() => {
                  setPage(1);
                  setLevelFilter(lvl);
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-white bg-white text-neutral-950'
                    : 'border-white/[0.1] bg-transparent text-neutral-400 hover:border-white/20 hover:text-white'
                }`}
              >
                {lvl || 'All'}
                {count !== null && (
                  <span className={`ml-1.5 tabular-nums ${active ? 'text-neutral-600' : 'text-neutral-500'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="grid gap-2.5 md:grid-cols-5">
        <div className="relative md:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search log messages or sources…"
            className="ops-input pl-9"
          />
        </div>
        <select
          value={serviceFilter}
          onChange={(e) => {
            setPage(1);
            setServiceFilter(e.target.value);
          }}
          aria-label="Filter by service"
          className="ops-input"
        >
          <option value="">All services</option>
          {services.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => {
            setPage(1);
            setSourceFilter(e.target.value);
          }}
          aria-label="Filter by data source"
          className="ops-input"
        >
          <option value="">All origins</option>
          <option value="ingested">Live ingested</option>
          <option value="simulated-demo">Simulated demo</option>
        </select>
        <select
          value={rangeFilter}
          onChange={(e) => {
            setPage(1);
            setRangeFilter(e.target.value);
          }}
          aria-label="Filter by time range"
          className="ops-input"
        >
          <option value="1h">Last 1 hour</option>
          <option value="6h">Last 6 hours</option>
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="">All time</option>
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={8} cols={4} />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Terminal}
          title="No events found"
          description="Try expanding the time range or ingest a structured event via the button above."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-surface">
          <div className="divide-y divide-white/[0.06]">
            {events.map((ev) => {
              const isOpen = expandedId === ev._id;
              return (
                <Fragment key={ev._id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setExpandedId(isOpen ? null : ev._id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedId(isOpen ? null : ev._id);
                      }
                    }}
                    className="flex cursor-pointer items-start gap-4 px-4 py-3.5 transition-colors hover:bg-white/[0.025]"
                  >
                    <span className="mt-0.5 text-neutral-600">
                      {isOpen ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span
                      className={`mt-0.5 w-11 shrink-0 font-mono text-[10px] font-semibold tracking-wider ${
                        LEVEL_COLORS[ev.level] || 'text-neutral-300'
                      }`}
                    >
                      {ev.level}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[12px] leading-relaxed text-neutral-100">
                        {ev.message}
                      </p>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {ev.serviceId?.name || 'Service'} · {ev.source}
                        {ev.dataSource === 'simulated-demo' ? ' · demo' : ' · ingested'}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[11px] text-neutral-500 tabular-nums">
                      {formatRelativeTime(ev.timestamp)}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="border-t border-white/[0.06] bg-[#070707] px-11 py-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-1.5 text-xs">
                          <p>
                            <span className="text-neutral-500">Timestamp:</span>{' '}
                            <span className="font-mono text-neutral-200">{formatDateTime(ev.timestamp)}</span>
                          </p>
                          <p>
                            <span className="text-neutral-500">Source:</span>{' '}
                            <span className="font-mono text-neutral-200">{ev.source}</span>
                          </p>
                          <p>
                            <span className="text-neutral-500">Environment:</span>{' '}
                            <span className="text-neutral-200">{ev.environment}</span>
                          </p>
                          <p>
                            <span className="text-neutral-500">Origin:</span>{' '}
                            <span className="text-neutral-200">
                              {ev.dataSource === 'ingested' ? 'Live ingested' : 'Simulated demo'}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="mb-1 text-[11px] text-neutral-500">Metadata payload</p>
                          <pre className="max-h-40 overflow-auto rounded-lg border border-white/[0.08] bg-canvas p-3 font-mono text-[11px] text-neutral-300">
                            {JSON.stringify(ev.metadata || {}, null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <IngestEventModal
        open={ingestOpen}
        onClose={() => setIngestOpen(false)}
        onSubmit={handleIngest}
        services={services}
        loading={ingesting}
      />
    </div>
  );
}
