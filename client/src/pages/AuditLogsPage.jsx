import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, FileText, Shield } from 'lucide-react';
import api from '../services/api';
import { PageHeader } from '../components/common/PageHeader';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { TableSkeleton } from '../components/common/Skeleton';
import { formatDateTime } from '../utils/format';

const RESOURCE_TYPES = [
  'Auth',
  'Service',
  'Deployment',
  'Incident',
  'Event',
  'Runbook',
  'Telemetry',
];

export function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 25 };
      if (typeFilter) params.resourceType = typeFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/audit-logs', { params });
      setLogs(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search, page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Organization"
        title="Audit trail"
        description="Immutable log of authentication, service, deployment, incident, and runbook operations."
      />

      <div className="inline-flex items-center rounded-full border border-white/[0.1] bg-[#0A0A0A] p-0.5">
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium text-neutral-400 transition-colors hover:text-white"
        >
          <FileText className="h-3 w-3" />
          Event logs
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1 text-xs font-medium text-neutral-950">
          <Shield className="h-3 w-3" />
          Audit trail
        </span>
      </div>

      <div className="ops-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search summary, actor, or action…"
            className="ops-input pl-9"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setPage(1);
            setTypeFilter(e.target.value);
          }}
          aria-label="Filter by resource type"
          className="ops-input sm:w-48"
        >
          <option value="">All resources</option>
          {RESOURCE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={8} cols={5} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No audit entries found"
          description="Operational changes and sign-in activity will appear here automatically."
        />
      ) : (
        <div className="ops-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-line-subtle bg-white/[0.015]">
                  <th className="ops-table-th">Timestamp</th>
                  <th className="ops-table-th">Actor</th>
                  <th className="ops-table-th">Resource</th>
                  <th className="ops-table-th">Action</th>
                  <th className="ops-table-th">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-white/[0.02]">
                    <td className="ops-table-td whitespace-nowrap font-mono text-[11px] text-ink-muted tabular-nums">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="ops-table-td whitespace-nowrap">
                      <span className="text-xs font-medium text-ink-primary">{log.actorName}</span>
                      <span className="ml-2">
                        <StatusBadge value={log.actorRole} />
                      </span>
                    </td>
                    <td className="ops-table-td text-xs text-ink-secondary">{log.resourceType}</td>
                    <td className="ops-table-td font-mono text-[11px] text-neutral-300">
                      {log.action}
                    </td>
                    <td className="ops-table-td text-xs text-ink-secondary">{log.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}
    </div>
  );
}
