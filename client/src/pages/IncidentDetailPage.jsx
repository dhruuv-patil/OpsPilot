import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, BookOpen, MessageSquarePlus, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Button } from '../components/common/Button';
import { Skeleton } from '../components/common/Skeleton';
import {
  INCIDENT_TRANSITIONS,
  formatDateTime,
  formatDuration,
  formatRelativeTime,
} from '../utils/format';

export function IncidentDetailPage() {
  const { id } = useParams();
  const { canWrite } = useAuth();

  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);

  const [statusNote, setStatusNote] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadIncident = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/incidents/${id}`);
      setIncident(data.data);
      setResolutionText(data.data.resolution || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadIncident();
    api
      .get('/auth/users')
      .then((res) => setUsers(res.data.data || []))
      .catch(() => {});
  }, [loadIncident]);

  const handleStatusChange = async (nextStatus) => {
    setUpdatingStatus(true);
    try {
      const payload = { status: nextStatus, note: statusNote.trim() };
      if (nextStatus === 'Resolved' || nextStatus === 'Closed') {
        payload.resolution = resolutionText.trim();
      }
      const { data } = await api.patch(`/incidents/${id}/status`, payload);
      setIncident(data.data);
      setStatusNote('');
      toast.success(`Incident moved to ${nextStatus}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setAddingNote(true);
    try {
      const { data } = await api.post(`/incidents/${id}/notes`, {
        content: noteText.trim(),
      });
      setIncident(data.data);
      setNoteText('');
      toast.success('Investigation note added');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAddingNote(false);
    }
  };

  const handleAssign = async (userId) => {
    try {
      const { data } = await api.put(`/incidents/${id}`, {
        assignedTo: userId || null,
      });
      setIncident(data.data);
      toast.success('Assignee updated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="space-y-4">
        <Link to="/incidents" className="inline-flex items-center gap-1.5 text-xs text-ink-secondary hover:text-ink-primary">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to incidents
        </Link>
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-sm text-red-300">
          {error || 'Incident not found.'}
        </div>
      </div>
    );
  }

  const nextTransitions = INCIDENT_TRANSITIONS[incident.status] || [];

  return (
    <div className="space-y-6">
      <Link
        to="/incidents"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary hover:text-ink-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to incidents
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Header summary */}
          <div className="ops-card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={incident.severity} />
              <StatusBadge value={incident.status} showDot />
              <StatusBadge value={incident.environment} />
            </div>
            <h1 className="mt-3 text-xl font-semibold tracking-tight text-ink-primary">
              {incident.title}
            </h1>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-secondary">
              {incident.description}
            </p>

            {incident.resolution && (
              <div className="mt-4 rounded-lg border border-emerald-500/25 bg-emerald-500/[0.06] p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Resolution summary
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/90">
                  {incident.resolution}
                </p>
              </div>
            )}
          </div>

          {/* Workflow transition controls */}
          {canWrite && nextTransitions.length > 0 && (
            <div className="ops-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-ink-primary">Update lifecycle status</h2>
              <input
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
                placeholder="Optional transition note for timeline…"
                className="ops-input"
              />
              {nextTransitions.includes('Resolved') && (
                <textarea
                  rows={2}
                  value={resolutionText}
                  onChange={(e) => setResolutionText(e.target.value)}
                  placeholder="Resolution details (recorded when moving to Resolved or Closed)"
                  className="ops-input resize-none"
                />
              )}
              <div className="flex flex-wrap gap-2">
                {nextTransitions.map((next) => (
                  <Button
                    key={next}
                    variant={next === 'Resolved' || next === 'Closed' ? 'primary' : 'secondary'}
                    size="sm"
                    loading={updatingStatus}
                    onClick={() => handleStatusChange(next)}
                  >
                    Move to {next}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {/* Investigation notes */}
          <div className="ops-card p-6">
            <h2 className="text-sm font-semibold text-ink-primary">
              Investigation notes ({incident.investigationNotes?.length || 0})
            </h2>

            {canWrite && (
              <form onSubmit={handleAddNote} className="mt-4 space-y-2.5">
                <textarea
                  rows={2}
                  required
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Record findings, metrics checked, or mitigation hypotheses…"
                  className="ops-input resize-none"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={addingNote}>
                    <MessageSquarePlus className="h-3.5 w-3.5" />
                    Add note
                  </Button>
                </div>
              </form>
            )}

            <div className="mt-5 space-y-3">
              {!incident.investigationNotes?.length ? (
                <p className="rounded-lg border border-dashed border-line-subtle p-5 text-center text-xs text-ink-muted">
                  No investigation notes logged yet.
                </p>
              ) : (
                incident.investigationNotes
                  .slice()
                  .reverse()
                  .map((note, idx) => (
                    <div
                      key={note._id || idx}
                      className="rounded-lg border border-line-subtle bg-canvas/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-ink-primary">{note.authorName}</span>
                        <span className="text-[11px] text-ink-muted tabular-nums">
                          {formatDateTime(note.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-ink-secondary">
                        {note.content}
                      </p>
                    </div>
                  ))
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="ops-card p-6">
            <h2 className="mb-4 text-sm font-semibold text-ink-primary">Lifecycle timeline</h2>
            <ol className="relative ml-2 space-y-4 border-l border-line-strong pl-5">
              {(incident.timeline || []).map((entry, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary" />
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge value={entry.toStatus} />
                    <span className="font-medium text-ink-primary">{entry.changedByName}</span>
                    <span className="text-[11px] text-ink-muted tabular-nums">
                      {formatDateTime(entry.changedAt)}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="mt-1 text-xs text-ink-secondary">{entry.note}</p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Metadata sidebar */}
        <div className="space-y-4">
          <div className="ops-card p-5 space-y-4">
            <h3 className="text-xs font-semibold text-ink-primary">Incident details</h3>

            <div>
              <p className="text-[11px] text-ink-muted">Affected service</p>
              {incident.serviceId ? (
                <Link
                  to={`/services/${incident.serviceId._id}`}
                  className="mt-0.5 block text-sm font-medium text-white hover:underline"
                >
                  {incident.serviceId.name}
                </Link>
              ) : (
                <p className="mt-0.5 text-sm text-ink-secondary">—</p>
              )}
            </div>

            <div>
              <label htmlFor="inc-detail-assignee" className="text-[11px] text-ink-muted">
                Assigned engineer
              </label>
              {canWrite ? (
                <select
                  id="inc-detail-assignee"
                  value={incident.assignedTo?._id || ''}
                  onChange={(e) => handleAssign(e.target.value)}
                  className="ops-input mt-1 py-1.5 text-xs"
                >
                  <option value="">Unassigned</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-0.5 text-sm text-ink-primary">
                  {incident.assignedTo?.name || 'Unassigned'}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-line-subtle pt-4">
              <div>
                <p className="text-[11px] text-ink-muted">Duration</p>
                <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-ink-primary tabular-nums">
                  <Clock className="h-3 w-3 text-ink-muted" />
                  {formatDuration(incident.durationMs)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Resolution time</p>
                <p className="mt-1 text-xs font-semibold text-emerald-400 tabular-nums">
                  {incident.resolutionTimeMs !== null
                    ? formatDuration(incident.resolutionTimeMs)
                    : 'Pending'}
                </p>
              </div>
            </div>

            <div className="space-y-2 border-t border-line-subtle pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-ink-muted">Created</span>
                <span className="text-ink-secondary tabular-nums">
                  {formatRelativeTime(incident.createdAt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-muted">Opened by</span>
                <span className="text-ink-secondary">{incident.createdBy?.name || 'System'}</span>
              </div>
              {incident.resolvedAt && (
                <div className="flex justify-between">
                  <span className="text-ink-muted">Resolved</span>
                  <span className="text-ink-secondary tabular-nums">
                    {formatDateTime(incident.resolvedAt)}
                  </span>
                </div>
              )}
              {incident.closedAt && (
                <div className="flex justify-between">
                  <span className="text-ink-muted">Closed</span>
                  <span className="text-ink-secondary tabular-nums">
                    {formatDateTime(incident.closedAt)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Linked runbooks */}
          <div className="ops-card p-5">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink-primary">
              <BookOpen className="h-3.5 w-3.5 text-neutral-400" />
              Linked runbooks
            </h3>
            <div className="mt-3 space-y-2">
              {!incident.linkedRunbooks?.length ? (
                <p className="text-xs text-ink-muted">No runbooks attached to this incident.</p>
              ) : (
                incident.linkedRunbooks.map((rb) => (
                  <Link
                    key={rb._id}
                    to={`/runbooks/${rb._id}`}
                    className="block rounded-lg border border-line-subtle bg-canvas/50 px-3 py-2.5 transition-colors hover:border-line-strong"
                  >
                    <p className="text-xs font-medium text-ink-primary">{rb.title}</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      {rb.category} · {rb.steps?.length || 0} steps
                    </p>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
