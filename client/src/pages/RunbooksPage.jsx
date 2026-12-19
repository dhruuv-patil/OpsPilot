import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, BookOpen, Search, Pencil, Trash2, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/common/PageHeader';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/Skeleton';
import { Pagination } from '../components/common/Pagination';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { RunbookFormModal } from '../components/runbooks/RunbookFormModal';
import { RUNBOOK_CATEGORIES } from '../utils/format';

export function RunbooksPage() {
  const { user, isAdmin, canWrite } = useAuth();

  const [runbooks, setRunbooks] = useState([]);
  const [services, setServices] = useState([]);
  const [meta, setMeta] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadRunbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (categoryFilter) params.category = categoryFilter;
      if (search.trim()) params.search = search.trim();
      const { data } = await api.get('/runbooks', { params });
      setRunbooks(data.data);
      setMeta(data.meta);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search, page]);

  useEffect(() => {
    loadRunbooks();
  }, [loadRunbooks]);

  useEffect(() => {
    api
      .get('/services', { params: { limit: 100 } })
      .then((res) => setServices(res.data.data || []))
      .catch(() => {});
  }, []);

  const canModify = (rb) =>
    isAdmin || (user?.role === 'Engineer' && rb.createdBy?._id === user?._id);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/runbooks/${editing._id}`, payload);
        toast.success('Runbook updated');
      } else {
        await api.post('/runbooks', payload);
        toast.success('Runbook created');
      }
      setModalOpen(false);
      setEditing(null);
      loadRunbooks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/runbooks/${deleteTarget._id}`);
      toast.success('Runbook deleted');
      setDeleteTarget(null);
      loadRunbooks();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Knowledge"
        title="Runbooks"
        description="Start from structured troubleshooting guides linked to your registered services and incidents."
        actions={
          canWrite && (
            <Button
              size="sm"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Create runbook
            </Button>
          )
        }
      />

      {/* Search + white active category pills matching Templates screenshot */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search runbooks..."
            className="ops-input pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['', ...RUNBOOK_CATEGORIES.slice(0, 6)].map((cat) => (
            <button
              key={cat || 'All'}
              type="button"
              onClick={() => {
                setPage(1);
                setCategoryFilter(cat);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? 'border-white bg-white text-neutral-950'
                  : 'border-white/[0.09] bg-[#0A0A0A] text-neutral-400 hover:border-white/20 hover:text-white'
              }`}
            >
              {cat || 'All'}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : runbooks.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No runbooks found"
          description="Create a structured runbook so responding engineers have clear steps during incidents."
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
                Create runbook
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {runbooks.map((rb) => (
              <div
                key={rb._id}
                className="ops-card flex flex-col justify-between p-5 transition-colors hover:border-white/[0.18]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-neutral-300">
                      {rb.steps?.length || 0} steps
                    </span>
                    {canModify(rb) && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(rb);
                            setModalOpen(true);
                          }}
                          className="rounded p-1 text-neutral-500 hover:bg-white/[0.06] hover:text-white"
                          aria-label={`Edit ${rb.title}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(rb)}
                          className="rounded p-1 text-neutral-500 hover:bg-red-500/10 hover:text-red-400"
                          aria-label={`Delete ${rb.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <h2 className="mt-4 text-sm font-semibold text-white">{rb.title}</h2>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                    {rb.category}
                  </p>
                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-400">
                    {rb.description}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
                  <span className="truncate rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-neutral-400">
                    {rb.serviceId?.name || 'Service'}
                  </span>
                  <Link
                    to={`/runbooks/${rb._id}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#000000] transition-colors hover:bg-[#E5E5E5]"
                  >
                    Open runbook
                    <ArrowRight className="h-3 w-3" />
                  </Link>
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
      )}

      <RunbookFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        services={services}
        initialData={editing}
        loading={saving}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete runbook"
        message={`Delete "${deleteTarget?.title}"? It will also be unlinked from any incidents referencing it.`}
        confirmLabel="Delete runbook"
        loading={deleting}
      />
    </div>
  );
}
