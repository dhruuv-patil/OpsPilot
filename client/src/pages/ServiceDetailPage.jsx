import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ServiceFormModal } from '../components/services/ServiceFormModal';
import { formatDateTime, formatRelativeTime } from '../utils/format';

export function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [tab, setTab] = useState('deployments');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/services/${id}`);
      setData(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (!isAdmin) return;
    api
      .get('/auth/users')
      .then((res) => setUsers(res.data.data || []))
      .catch(() => {});
  }, [isAdmin]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data?.service) {
    return (
      <div className="space-y-4">
        <Link to="/services" className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink-primary">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to services
        </Link>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
          {error || 'Service not found.'}
        </div>
      </div>
    );
  }

  const { service, deployments, incidents, events, runbooks } = data;
  const canModify =
    isAdmin || (user?.role === 'Engineer' && service.owner?._id === user?._id);

  const handleUpdate = async (payload) => {
    setSaving(true);
    try {
      await api.put(`/services/${service._id}`, payload);
      toast.success('Service updated');
      setEditOpen(false);
      loadDetail();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/services/${service._id}`);
      toast.success(`Deleted "${service.name}"`);
      navigate('/services');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to services
      </Link>

      {/* Header card */}
      <div className="ops-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-ink-primary">
                {service.name}
              </h1>
              <StatusBadge value={service.status} showDot />
              <StatusBadge value={service.environment} />
            </div>
            <p className="mt-2 max-w-2xl text-sm text-ink-secondary">
              {service.description || 'No description provided for this service.'}
            </p>
            {service.tags?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {service.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded border border-line-subtle bg-elevated px-2 py-0.5 text-[11px] text-ink-secondary"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {canModify && (
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" /> Edit
              </Button>
              <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </Button>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-4 border-t border-line-subtle pt-5 sm:grid-cols-4">
          <div>
            <p className="text-[11px] text-ink-muted">Owner</p>
            <p className="mt-1 text-sm font-medium text-ink-primary">
              {service.owner?.name || 'Unassigned'}
            </p>
            <p className="text-[11px] text-ink-muted">{service.owner?.email}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-[11px] text-ink-muted">Health endpoint</p>
            <p className="mt-1 truncate font-mono text-xs text-neutral-200">
              {service.endpoint || 'Not configured'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-ink-muted">Last updated</p>
            <p className="mt-1 text-xs font-medium text-ink-primary tabular-nums">
              {formatDateTime(service.updatedAt)}
            </p>
            {service.repositoryUrl && (
              <a
                href={service.repositoryUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-neutral-300 hover:text-white"
              >
                Repository <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-line-subtle">
        {[
          { id: 'deployments', label: `Deployments (${deployments.length})` },
          { id: 'incidents', label: `Incidents (${incidents.length})` },
          { id: 'events', label: `Events (${events.length})` },
          { id: 'runbooks', label: `Runbooks (${runbooks.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'border-primary text-ink-primary'
                : 'border-transparent text-ink-secondary hover:text-ink-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab panels */}
      <div className="ops-card overflow-hidden">
        {tab === 'deployments' && (
          <div className="divide-y divide-line-subtle">
            {deployments.length === 0 ? (
              <p className="p-8 text-center text-xs text-ink-secondary">
                No deployments recorded for this service.
              </p>
            ) : (
              deployments.map((d) => (
                <div key={d._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                  <div>
                    <span className="font-mono text-xs font-medium text-neutral-200">{d.version}</span>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {d.releaseNotes || 'No release notes'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <StatusBadge value={d.environment} />
                    <StatusBadge value={d.status} showDot />
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {formatRelativeTime(d.createdAt)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'incidents' && (
          <div className="divide-y divide-line-subtle">
            {incidents.length === 0 ? (
              <p className="p-8 text-center text-xs text-ink-secondary">
                No incidents recorded for this service.
              </p>
            ) : (
              incidents.map((inc) => (
                <Link
                  key={inc._id}
                  to={`/incidents/${inc._id}`}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.02]"
                >
                  <div>
                    <p className="text-sm font-medium text-ink-primary">{inc.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      Assigned to {inc.assignedTo?.name || 'Unassigned'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={inc.severity} />
                    <StatusBadge value={inc.status} showDot />
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {formatRelativeTime(inc.createdAt)}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {tab === 'events' && (
          <div className="divide-y divide-line-subtle">
            {events.length === 0 ? (
              <p className="p-8 text-center text-xs text-ink-secondary">
                No events logged for this service.
              </p>
            ) : (
              events.map((ev) => (
                <div key={ev._id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <StatusBadge value={ev.level} />
                      <span className="font-mono text-[11px] text-ink-muted">{ev.source}</span>
                    </div>
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-xs text-ink-primary">{ev.message}</p>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'runbooks' && (
          <div className="divide-y divide-line-subtle">
            {runbooks.length === 0 ? (
              <p className="p-8 text-center text-xs text-ink-secondary">
                No runbooks linked to this service yet.
              </p>
            ) : (
              runbooks.map((rb) => (
                <Link
                  key={rb._id}
                  to={`/runbooks/${rb._id}`}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-white/[0.02]"
                >
                  <div>
                    <p className="text-sm font-medium text-ink-primary">{rb.title}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      {rb.category} · {rb.steps?.length || 0} steps
                    </p>
                  </div>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {formatRelativeTime(rb.updatedAt)}
                  </span>
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      <ServiceFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={service}
        users={users}
        isAdmin={isAdmin}
        loading={saving}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete service"
        message={`Delete "${service.name}" and all linked deployments, incidents, events, and runbooks?`}
        confirmLabel="Delete service"
        loading={deleting}
      />
    </div>
  );
}
