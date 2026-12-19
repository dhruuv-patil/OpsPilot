import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ENVIRONMENTS } from '../../utils/format';

export function DeploymentFormModal({
  open,
  onClose,
  onSubmit,
  services = [],
  users = [],
  isAdmin = false,
  loading = false,
}) {
  const [form, setForm] = useState({
    serviceId: '',
    version: '',
    environment: 'Staging',
    triggeredBy: '',
    status: 'Pending',
    releaseNotes: '',
  });

  useEffect(() => {
    if (open) {
      setForm({
        serviceId: services[0]?._id || '',
        version: '',
        environment: services[0]?.environment || 'Staging',
        triggeredBy: '',
        status: 'Pending',
        releaseNotes: '',
      });
    }
  }, [open, services]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      serviceId: form.serviceId,
      version: form.version.trim(),
      environment: form.environment,
      status: form.status,
      releaseNotes: form.releaseNotes.trim(),
    };
    if (isAdmin && form.triggeredBy) {
      payload.triggeredBy = form.triggeredBy;
    }
    onSubmit(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create deployment record"
      description="Records a simulated deployment lifecycle inside OpsPilot. Does not deploy live infrastructure."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="dep-service" className="ops-label">
            Service
          </label>
          <select
            id="dep-service"
            required
            value={form.serviceId}
            onChange={handleChange('serviceId')}
            className="ops-input"
          >
            <option value="">Select a service…</option>
            {services.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.environment})
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="dep-version" className="ops-label">
              Release version
            </label>
            <input
              id="dep-version"
              required
              value={form.version}
              onChange={handleChange('version')}
              placeholder="v2.15.0"
              className="ops-input font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="dep-env" className="ops-label">
              Environment
            </label>
            <select
              id="dep-env"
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
            <label htmlFor="dep-status" className="ops-label">
              Initial state
            </label>
            <select
              id="dep-status"
              value={form.status}
              onChange={handleChange('status')}
              className="ops-input"
            >
              <option value="Pending">Pending</option>
              <option value="Running">Running</option>
            </select>
          </div>
          {isAdmin && (
            <div>
              <label htmlFor="dep-owner" className="ops-label">
                Deployment owner
              </label>
              <select
                id="dep-owner"
                value={form.triggeredBy}
                onChange={handleChange('triggeredBy')}
                className="ops-input"
              >
                <option value="">Assign to me</option>
                {users.map((u) => (
                  <option key={u._id} value={u._id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="dep-notes" className="ops-label">
            Release notes
          </label>
          <textarea
            id="dep-notes"
            rows={3}
            value={form.releaseNotes}
            onChange={handleChange('releaseNotes')}
            placeholder="Summary of changes, migrations, or rollout plan"
            className="ops-input resize-none"
          />
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-subtle pt-4">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={loading}>
            Create simulated deployment
          </Button>
        </div>
      </form>
    </Modal>
  );
}
