import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { INCIDENT_SEVERITIES, ENVIRONMENTS } from '../../utils/format';

export function IncidentFormModal({
  open,
  onClose,
  onSubmit,
  services = [],
  users = [],
  runbooks = [],
  loading = false,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    serviceId: '',
    environment: 'Production',
    severity: 'High',
    assignedTo: '',
    linkedRunbooks: [],
  });

  useEffect(() => {
    if (open) {
      setForm({
        title: '',
        description: '',
        serviceId: services[0]?._id || '',
        environment: services[0]?.environment || 'Production',
        severity: 'High',
        assignedTo: '',
        linkedRunbooks: [],
      });
    }
  }, [open, services]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const toggleRunbook = (id) => {
    setForm((prev) => ({
      ...prev,
      linkedRunbooks: prev.linkedRunbooks.includes(id)
        ? prev.linkedRunbooks.filter((x) => x !== id)
        : [...prev.linkedRunbooks, id],
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      serviceId: form.serviceId,
      environment: form.environment,
      severity: form.severity,
      assignedTo: form.assignedTo || null,
      linkedRunbooks: form.linkedRunbooks,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Declare incident"
      description="Create a tracked incident record and assign an on-call engineer."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="inc-title" className="ops-label">
            Incident title
          </label>
          <input
            id="inc-title"
            required
            minLength={3}
            value={form.title}
            onChange={handleChange('title')}
            placeholder="Elevated 5xx error rate on billing-api"
            className="ops-input"
          />
        </div>

        <div>
          <label htmlFor="inc-desc" className="ops-label">
            Description & impact
          </label>
          <textarea
            id="inc-desc"
            required
            minLength={5}
            rows={3}
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Describe observed symptoms, scope of impact, and detection time."
            className="ops-input resize-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="inc-service" className="ops-label">
              Affected service
            </label>
            <select
              id="inc-service"
              required
              value={form.serviceId}
              onChange={handleChange('serviceId')}
              className="ops-input"
            >
              <option value="">Select service…</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.environment})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="inc-env" className="ops-label">
              Environment
            </label>
            <select
              id="inc-env"
              value={form.environment}
              onChange={handleChange('environment')}
              className="ops-input"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="inc-severity" className="ops-label">
              Severity
            </label>
            <select
              id="inc-severity"
              value={form.severity}
              onChange={handleChange('severity')}
              className="ops-input"
            >
              {INCIDENT_SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="inc-assignee" className="ops-label">
              Assign engineer
            </label>
            <select
              id="inc-assignee"
              value={form.assignedTo}
              onChange={handleChange('assignedTo')}
              className="ops-input"
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        {runbooks.length > 0 && (
          <div>
            <span className="ops-label">Link runbooks (optional)</span>
            <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-lg border border-line-subtle bg-[#070707] p-2.5">
              {runbooks.map((rb) => (
                <label
                  key={rb._id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-ink-secondary hover:bg-white/[0.03] hover:text-ink-primary"
                >
                  <input
                    type="checkbox"
                    checked={form.linkedRunbooks.includes(rb._id)}
                    onChange={() => toggleRunbook(rb._id)}
                    className="rounded border-line-strong bg-canvas text-primary focus:ring-primary/40"
                  />
                  <span className="truncate">{rb.title}</span>
                  <span className="ml-auto text-[10px] text-ink-muted">{rb.category}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2.5 border-t border-line-subtle pt-4">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={loading}>
            Declare incident
          </Button>
        </div>
      </form>
    </Modal>
  );
}
