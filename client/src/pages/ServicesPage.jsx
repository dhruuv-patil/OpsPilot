import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Server, Pencil, Trash2, ArrowUpRight, LayoutGrid, List } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import { Button } from '../components/common/Button';
import { StatusBadge } from '../components/common/StatusBadge';
import { Pagination } from '../components/common/Pagination';
import { EmptyState } from '../components/common/EmptyState';
import { CardSkeleton, TableSkeleton } from '../components/common/Skeleton';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ServiceFormModal } from '../components/services/ServiceFormModal';
import { SERVICE_STATUSES, formatRelativeTime } from '../utils/format';

export function ServicesPage() {
  const { user, isAdmin, canWrite } = useAuth();
  const { environment } = useEnvironment();

  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (environment !== 'All') params.environment = environment;
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/services', { params });
      setServices(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [environment, statusFilter, search, page]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    if (!isAdmin) return;
    api
      .get('/auth/users')
      .then((res) => setUsers(res.data.data || []))
      .catch(() => {});
  }, [isAdmin]);

  const canModify = (svc) =>
    isAdmin || (user?.role === 'Engineer' && svc.owner?._id === user?._id);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/services/${editing._id}`, payload);
        toast.success(`Updated "${payload.name}"`);
      } else {
        await api.post('/services', payload);
        toast.success(`Registered "${payload.name}"`);
      }
      setModalOpen(false);
      setEditing(null);
      loadServices();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/services/${deletingTarget._id}`);
      toast.success(`Deleted "${deletingTarget.name}"`);
      setDeletingTarget(null);
      loadServices();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const healthyCount = services.filter((s) => s.status === 'Healthy').length;
  const degradedCount = services.filter((s) => s.status === 'Degraded').length;
  const downCount = services.filter((s) => s.status === 'Down').length;

  return (
    <div className="space-y-5">
      {/* Control-plane header card matching Workflows screenshot */}
      <div className="ops-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="ops-eyebrow mb-1.5 flex items-center gap-1.5">
              <Server className="h-3 w-3" />
              Service catalog
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Services</h1>
            <p className="mt-1 text-sm text-neutral-400">
              Register, own, and track your applications across environments from one place.
            </p>
          </div>

          {canWrite && (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              New service
            </Button>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 divide-y divide-white/[0.07] rounded-lg border border-white/[0.07] bg-[#070707] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[
            { label: 'Total services', value: meta?.total ?? services.length, dot: 'bg-neutral-500', note: 'In scope' },
            { label: 'Healthy', value: healthyCount, dot: 'bg-emerald-500', note: 'Showing on page' },
            { label: 'Degraded', value: degradedCount, dot: 'bg-amber-500', note: 'Needs attention' },
            { label: 'Down', value: downCount, dot: 'bg-red-500', note: 'Unavailable' },
          ].map((stat) => (
            <div key={stat.label} className="px-4 py-3.5">
              <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                {stat.label}
              </p>
              <p className="mt-1.5 text-xl font-semibold text-white tabular-nums">{stat.value}</p>
              <p className="mt-1 flex items-center gap-1.5 text-[11px] text-neutral-500">
                <span className={`h-1.5 w-1.5 rounded-full ${stat.dot}`} />
                {stat.note}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Search + filter pills + grid/table toggle */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search services..."
            className="ops-input pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#0A0A0A] p-0.5">
            {['', ...SERVICE_STATUSES].map((st) => (
              <button
                key={st || 'All'}
                type="button"
                onClick={() => {
                  setPage(1);
                  setStatusFilter(st);
                }}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-white text-neutral-950'
                    : 'text-neutral-400 hover:text-white'
                }`}
              >
                {st || 'All'}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-lg border border-white/[0.09] bg-[#0A0A0A] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-md p-1.5 ${
                viewMode === 'grid' ? 'bg-white text-neutral-950' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-md p-1.5 ${
                viewMode === 'table' ? 'bg-white text-neutral-950' : 'text-neutral-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        viewMode === 'grid' ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <TableSkeleton rows={5} cols={6} />
        )
      ) : services.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No services found"
          description="Register a service or widen your search and environment filters."
          action={
            canWrite && (
              <Button
                size="sm"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                New service
              </Button>
            )
          }
        />
      ) : viewMode === 'grid' ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => (
              <div
                key={svc._id}
                className="group ops-card flex flex-col justify-between p-5 transition-colors hover:border-white/[0.18]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/services/${svc._id}`}
                      className="text-sm font-semibold text-white group-hover:text-neutral-100"
                    >
                      {svc.name}
                    </Link>
                    <StatusBadge value={svc.status} showDot />
                  </div>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-400">
                    {svc.description || 'No description provided.'}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-3.5">
                  <div className="flex items-center gap-2">
                    <StatusBadge value={svc.environment} />
                    <span className="text-[11px] text-neutral-500">
                      {svc.owner?.name?.split(' ')[0] || 'Unassigned'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1">
                    {canModify(svc) && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(svc);
                            setModalOpen(true);
                          }}
                          className="rounded p-1 text-neutral-500 hover:bg-white/[0.06] hover:text-white"
                          aria-label={`Edit ${svc.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTarget(svc)}
                          className="rounded p-1 text-neutral-500 hover:bg-red-500/10 hover:text-red-400"
                          aria-label={`Delete ${svc.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <Link
                      to={`/services/${svc._id}`}
                      className="ml-1 inline-flex items-center gap-0.5 text-xs font-medium text-neutral-400 hover:text-white"
                    >
                      Open
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {meta?.totalPages > 1 && (
            <div className="ops-card overflow-hidden">
              <Pagination meta={meta} onPageChange={setPage} />
            </div>
          )}
        </>
      ) : (
        <div className="ops-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.015]">
                  <th className="ops-table-th">Service</th>
                  <th className="ops-table-th">Environment</th>
                  <th className="ops-table-th">Status</th>
                  <th className="ops-table-th">Owner</th>
                  <th className="ops-table-th">Updated</th>
                  <th className="ops-table-th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {services.map((svc) => (
                  <tr key={svc._id} className="hover:bg-white/[0.02]">
                    <td className="ops-table-td">
                      <Link
                        to={`/services/${svc._id}`}
                        className="font-medium text-white hover:underline"
                      >
                        {svc.name}
                      </Link>
                    </td>
                    <td className="ops-table-td">
                      <StatusBadge value={svc.environment} />
                    </td>
                    <td className="ops-table-td">
                      <StatusBadge value={svc.status} showDot />
                    </td>
                    <td className="ops-table-td text-xs text-neutral-300">
                      {svc.owner?.name || 'Unassigned'}
                    </td>
                    <td className="ops-table-td text-xs text-neutral-500 tabular-nums">
                      {formatRelativeTime(svc.updatedAt)}
                    </td>
                    <td className="ops-table-td text-right">
                      <Link
                        to={`/services/${svc._id}`}
                        className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-white"
                      >
                        Open <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </div>
      )}

      <ServiceFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialData={editing}
        users={users}
        isAdmin={isAdmin}
        loading={saving}
      />

      <ConfirmDialog
        open={Boolean(deletingTarget)}
        onClose={() => setDeletingTarget(null)}
        onConfirm={handleDelete}
        title="Delete service"
        message={`Delete "${deletingTarget?.name}" along with all associated deployments, incidents, event logs, and runbooks? This action cannot be undone.`}
        confirmLabel="Delete service"
        loading={deleting}
      />
    </div>
  );
}
