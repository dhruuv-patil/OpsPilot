import { useState, useEffect, useCallback } from 'react';
import { Plus, Rocket, RotateCcw, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { DemoBanner } from '../components/common/DemoBanner';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { TableSkeleton } from '../components/common/Skeleton';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DeploymentFormModal } from '../components/deployments/DeploymentFormModal';
import {
  DEPLOYMENT_STATUSES,
  DEPLOYMENT_TRANSITIONS,
  formatDateTime,
} from '../utils/format';

export function DeploymentsPage() {
  const { isAdmin, canWrite } = useAuth();
  const { environment } = useEnvironment();

  const [deployments, setDeployments] = useState([]);
  const [services, setServices] = useState([]);
  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [rollbackTarget, setRollbackTarget] = useState(null);
  const [rollingBack, setRollingBack] = useState(false);

  const loadDeployments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 15 };
      if (environment !== 'All') params.environment = environment;
      if (statusFilter) params.status = statusFilter;
      if (serviceFilter) params.serviceId = serviceFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/deployments', { params });
      setDeployments(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [environment, statusFilter, serviceFilter, search, page]);

  useEffect(() => {
    loadDeployments();
  }, [loadDeployments]);

  useEffect(() => {
    api
      .get('/services', { params: { limit: 100 } })
      .then((res) => setServices(res.data.data || []))
      .catch(() => {});
    if (isAdmin) {
      api
        .get('/auth/users')
        .then((res) => setUsers(res.data.data || []))
        .catch(() => {});
    }
  }, [isAdmin]);

  const handleCreate = async (payload) => {
    setCreating(true);
    try {
      await api.post('/deployments', payload);
      toast.success(`Created simulated deployment ${payload.version}`);
      setCreateOpen(false);
      loadDeployments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleTransition = async (dep, nextStatus) => {
    try {
      await api.patch(`/deployments/${dep._id}/status`, {
        status: nextStatus,
        note: `Simulated transition to ${nextStatus}`,
      });
      toast.success(`${dep.version} moved to ${nextStatus}`);
      loadDeployments();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRollback = async () => {
    if (!rollbackTarget) return;
    setRollingBack(true);
    try {
      await api.post(`/deployments/${rollbackTarget._id}/rollback`, {
        note: `Simulated rollback initiated from Deployments console for ${rollbackTarget.version}`,
      });
      toast.success(`Rollback record created for ${rollbackTarget.version}`);
      setRollbackTarget(null);
      loadDeployments();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRollingBack(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Deployments"
        description="Track release records, lifecycle transitions, and rollback actions with full audit history."
        badge={
          <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-neutral-300">
            Simulated lifecycle
          </span>
        }
        actions={
          canWrite && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              New deployment
            </Button>
          )
        }
      />

      <DemoBanner
        label="Simulated Deployment Operations"
        message="Deployment creation, status transitions, and rollbacks are persisted workflow records for MVP demonstration. They do not deploy or roll back live cloud infrastructure."
      />

      {/* Filters */}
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
            placeholder="Search by version or release notes…"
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
          className="ops-input md:w-48"
        >
          <option value="">All services</option>
          {services.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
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
          {DEPLOYMENT_STATUSES.map((st) => (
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
      ) : deployments.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="No deployments found"
          description="Create a simulated deployment record or clear your active filters."
          action={
            canWrite && (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New deployment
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
                  <th className="ops-table-th">Version</th>
                  <th className="ops-table-th">Service</th>
                  <th className="ops-table-th">Environment</th>
                  <th className="ops-table-th">Status</th>
                  <th className="ops-table-th">Initiated by</th>
                  <th className="ops-table-th">Timestamp</th>
                  {canWrite && <th className="ops-table-th text-right">Workflow</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-subtle">
                {deployments.map((dep) => {
                  const nextStates = (DEPLOYMENT_TRANSITIONS[dep.status] || []).filter(
                    (s) => s !== 'Rolled Back'
                  );
                  return (
                    <tr key={dep._id} className="transition-colors hover:bg-white/[0.02]">
                      <td className="ops-table-td">
                        <span className="font-mono text-xs font-medium text-neutral-200">
                          {dep.version}
                        </span>
                        {dep.releaseNotes && (
                          <p className="mt-0.5 max-w-xs truncate text-[11px] text-ink-muted">
                            {dep.releaseNotes}
                          </p>
                        )}
                      </td>
                      <td className="ops-table-td font-medium">
                        {dep.serviceId?.name || 'Deleted service'}
                      </td>
                      <td className="ops-table-td">
                        <StatusBadge value={dep.environment} />
                      </td>
                      <td className="ops-table-td">
                        <StatusBadge value={dep.status} showDot />
                      </td>
                      <td className="ops-table-td text-xs text-ink-secondary">
                        {dep.triggeredBy?.name || 'System'}
                      </td>
                      <td className="ops-table-td text-xs text-ink-muted tabular-nums">
                        {formatDateTime(dep.createdAt)}
                      </td>
                      {canWrite && (
                        <td className="ops-table-td">
                          <div className="flex items-center justify-end gap-1.5">
                            {nextStates.map((nextState) => (
                              <Button
                                key={nextState}
                                variant="secondary"
                                size="sm"
                                className="px-2.5 py-1 text-[11px]"
                                onClick={() => handleTransition(dep, nextState)}
                              >
                                {nextState}
                              </Button>
                            ))}
                            {dep.status === 'Successful' && (
                              <Button
                                variant="danger"
                                size="sm"
                                className="px-2.5 py-1 text-[11px]"
                                onClick={() => setRollbackTarget(dep)}
                              >
                                <RotateCcw className="h-3 w-3" />
                                Rollback
                              </Button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <DeploymentFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreate}
        services={services}
        users={users}
        isAdmin={isAdmin}
        loading={creating}
      />

      <ConfirmDialog
        open={Boolean(rollbackTarget)}
        onClose={() => setRollbackTarget(null)}
        onConfirm={handleRollback}
        title="Record simulated rollback"
        message={`Mark "${rollbackTarget?.version}" on ${rollbackTarget?.serviceId?.name} as Rolled Back and create a rollback audit record? No live infrastructure will be touched.`}
        confirmLabel="Record rollback"
        loading={rollingBack}
      />
    </div>
  );
}
