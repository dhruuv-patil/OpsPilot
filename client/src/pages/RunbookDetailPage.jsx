import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { RunbookFormModal } from '../components/runbooks/RunbookFormModal';
import { formatDateTime } from '../utils/format';

export function RunbookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [data, setData] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/runbooks/${id}`);
      setData(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
    api
      .get('/services', { params: { limit: 100 } })
      .then((res) => setServices(res.data.data || []))
      .catch(() => {});
  }, [loadDetail]);

  const copyCommand = async (cmd, idx) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedIdx(idx);
      toast.success('Command copied');
      setTimeout(() => setCopiedIdx(null), 1500);
    } catch {
      toast.error('Unable to copy command');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !data?.runbook) {
    return (
      <div className="space-y-4">
        <Link to="/runbooks" className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink-primary">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to runbooks
        </Link>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
          {error || 'Runbook not found.'}
        </div>
      </div>
    );
  }

  const { runbook, linkedIncidents } = data;
  const canModify =
    isAdmin || (user?.role === 'Engineer' && runbook.createdBy?._id === user?._id);

  const handleUpdate = async (payload) => {
    setSaving(true);
    try {
      await api.put(`/runbooks/${runbook._id}`, payload);
      toast.success('Runbook updated');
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
      await api.delete(`/runbooks/${runbook._id}`);
      toast.success('Runbook deleted');
      navigate('/runbooks');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to="/runbooks"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to runbooks
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="ops-card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="rounded border border-white/12 bg-white/[0.04] px-2 py-0.5 text-[11px] font-medium text-neutral-300">
                  {runbook.category}
                </span>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-primary">
                  {runbook.title}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {runbook.description}
                </p>
              </div>
              {canModify && (
                <div className="flex shrink-0 items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Structured sequence of steps */}
          <div className="space-y-3">
            {runbook.steps.map((step, idx) => (
              <div key={idx} className="ops-card p-5">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-xs font-semibold text-white tabular-nums">
                    {step.order || idx + 1}
                  </span>
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <h2 className="text-sm font-semibold text-ink-primary">{step.title}</h2>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {step.instruction}
                    </p>
                    {step.command && (
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-line-subtle bg-[#050505] px-3.5 py-2.5">
                        <code className="overflow-x-auto font-mono text-xs text-neutral-200">
                          {step.command}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyCommand(step.command, idx)}
                          className="shrink-0 rounded p-1 text-ink-muted hover:bg-white/5 hover:text-ink-primary"
                          aria-label="Copy command"
                        >
                          {copiedIdx === idx ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    )}
                    {step.expectedOutcome && (
                      <p className="rounded-md border border-emerald-500/20 bg-emerald-500/[0.05] px-3 py-2 text-xs text-emerald-200/90">
                        <span className="font-medium text-emerald-300">Expected outcome:</span>{' '}
                        {step.expectedOutcome}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar info */}
        <div className="space-y-4">
          <div className="ops-card space-y-3 p-5 text-xs">
            <h3 className="font-semibold text-ink-primary">Metadata</h3>
            <div>
              <p className="text-ink-muted">Service</p>
              {runbook.serviceId ? (
                <Link
                  to={`/services/${runbook.serviceId._id}`}
                  className="mt-0.5 block font-medium text-white hover:underline"
                >
                  {runbook.serviceId.name}
                </Link>
              ) : (
                <p className="mt-0.5 text-ink-secondary">—</p>
              )}
            </div>
            <div>
              <p className="text-ink-muted">Author</p>
              <p className="mt-0.5 text-ink-primary">{runbook.createdBy?.name || 'System'}</p>
            </div>
            <div>
              <p className="text-ink-muted">Last updated</p>
              <p className="mt-0.5 text-ink-secondary tabular-nums">
                {formatDateTime(runbook.updatedAt)}
              </p>
            </div>
            {runbook.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {runbook.tags.map((tag) => (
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

          <div className="ops-card p-5">
            <h3 className="text-xs font-semibold text-ink-primary">Linked incidents</h3>
            <div className="mt-3 space-y-2">
              {!linkedIncidents?.length ? (
                <p className="text-xs text-ink-muted">No incidents reference this runbook.</p>
              ) : (
                linkedIncidents.map((inc) => (
                  <Link
                    key={inc._id}
                    to={`/incidents/${inc._id}`}
                    className="block rounded-lg border border-line-subtle bg-canvas/50 p-3 hover:border-line-strong"
                  >
                    <div className="flex items-center gap-1.5">
                      <StatusBadge value={inc.severity} />
                      <StatusBadge value={inc.status} />
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-ink-primary">{inc.title}</p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      <RunbookFormModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        services={services}
        initialData={runbook}
        loading={saving}
      />

      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete runbook"
        message={`Delete "${runbook.title}"?`}
        confirmLabel="Delete runbook"
        loading={deleting}
      />
    </div>
  );
}
