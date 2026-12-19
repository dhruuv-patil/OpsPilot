import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, AlertTriangle, Search, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { TableSkeleton } from '../components/common/Skeleton';
import { IncidentFormModal } from '../components/incidents/IncidentFormModal';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  formatDuration,
  formatRelativeTime,
} from '../utils/format';

export function IncidentsPage() {
  const { canWrite } = useAuth();
  const { environment } = useEnvironment();

  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [runbooks, setRunbooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (environment !== 'All') params.environment = environment;
      if (severityFilter) params.severity = severityFilter;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/incidents', { params });
      setIncidents(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [environment, severityFilter, statusFilter, search, page]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  useEffect(() => {
    Promise.all([
      api.get('/services', { params: { limit: 100 } }),
      api.get('/auth/users'),
      api.get('/runbooks', { params: { limit: 100 } }),
    ])
      .then(([sRes, uRes, rRes]) => {
        setServices(sRes.data.data || []);
        setUsers(uRes.data.data || []);
        setRunbooks(rRes.data.data || []);
      })
      .catch(() => {});
  }, []);

  const handleCreate = async (payload) => {
    setCreating(true);
    try {
      await api.post('/incidents', payload);
      toast.success('Incident declared');
      setCreateOpen(false);
      loadIncidents();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Reliability"
        title="Incidents"
        description="Coordinate incident investigation, severity triage, resolution notes, and linked runbooks."
        actions={
          canWrite && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Declare incident
            </Button>
          )
        }
      />

      <div className="ops-card flex flex-col gap-3 p-3.5 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search incident title, description, or resolution…"
            className="ops-input pl-9"
          />
        </div>
        <select
          value={severityFilter}
          onChange={(e) => {
            setPage(1);
            setSeverityFilter(e.target.value);
          }}
          aria-label="Filter by severity"
          className="ops-input md:w-40"
        >
          <option value="">All severities</option>
          {INCIDENT_SEVERITIES.map((sev) => (
            <option key={sev} value={sev}>
              {sev}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value);
          }}
          aria-label="Filter by status"
          className="ops-input md:w-44"
        >
          <option value="">All statuses</option>
          {INCIDENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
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
        <TableSkeleton rows={6} cols={6} />
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No incidents match these filters"
          description="Declare an incident to begin tracking investigation notes and resolution time."
          action={
            canWrite && (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Declare incident
              </Button>
            )
          }
        />
      ) : (
        <div className="ops-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-line-subtle bg-white/[0.015]">
                  <th className="ops-table-th">Incident</th>
                  <th className="ops-table-th">Severity</th>
                  <th className="ops-table-th">Status</th>
                  <th className="ops-table-th">Service</th>
                  <th className="ops-table-th">Assigned</th>
                  <th className="ops-table-th">Duration</th>
                  <th className="ops-table-th text-right">Opened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {incidents.map((inc) => (
                  <tr key={inc._id} className="transition-colors hover:bg-white/[0.02]">
                    <td className="ops-table-td max-w-sm">
                      <Link
                        to={`/incidents/${inc._id}`}
                        className="font-medium text-ink-primary hover:underline"
                      >
                        {inc.title}
                      </Link>
                      <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                        {inc.description}
                      </p>
                    </td>
                    <td className="ops-table-td">
                      <StatusBadge value={inc.severity} />
                    </td>
                    <td className="ops-table-td">
                      <StatusBadge value={inc.status} showDot />
                    </td>
                    <td className="ops-table-td text-xs text-ink-secondary">
                      {inc.serviceId?.name || 'Service'}
                    </td>
                    <td className="ops-table-td text-xs text-ink-secondary">
                      {inc.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="ops-table-td text-xs text-ink-secondary tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-ink-muted" />
                        {formatDuration(inc.resolutionTimeMs ?? inc.durationMs)}
                      </span>
                    </td>
                    <td className="ops-table-td text-right text-xs text-ink-muted tabular-nums">
                      {formatRelativeTime(inc.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <IncidentFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        services={services}
        users={users}
        runbooks={runbooks}
        loading={creating}
      />
    </div>
  );
}
