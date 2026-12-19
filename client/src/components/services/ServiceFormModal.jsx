import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ENVIRONMENTS, SERVICE_STATUSES } from '../../utils/format';

export function ServiceFormModal({
  open,
  onClose,
  onSubmit,
  initialData = null,
  users = [],
  isAdmin = false,
  loading = false,
}) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    environment: 'Production',
    status: 'Healthy',
    endpoint: '',
    repositoryUrl: '',
    owner: '',
    tags: '',
  });

  useEffect(() => {
    if (open) {
      if (initialData) {
        setForm({
          name: initialData.name || '',
          description: initialData.description || '',
          environment: initialData.environment || 'Production',
          status: initialData.status || 'Healthy',
          endpoint: initialData.endpoint || '',
          repositoryUrl: initialData.repositoryUrl || '',
          owner: initialData.owner?._id || initialData.owner || '',
          tags: (initialData.tags || []).join(', '),
        });
      } else {
        setForm({
          name: '',
          description: '',
          environment: 'Production',
          status: 'Healthy',
          endpoint: '',
          repositoryUrl: '',
          owner: '',
          tags: '',
        });
      }
    }
  }, [open, initialData]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      environment: form.environment,
      status: form.status,
      endpoint: form.endpoint.trim(),
      repositoryUrl: form.repositoryUrl.trim(),
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10),
    };
    if (isAdmin && form.owner) {
      payload.owner = form.owner;
    }
    onSubmit(payload);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit service' : 'Register service'}
      description="Track application ownership, environment, health state, and endpoint metadata."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="svc-name" className="ops-label">
              Service name
            </label>
            <input
              id="svc-name"
              required
              minLength={2}
              value={form.name}
              onChange={handleChange('name')}
              placeholder="payments-api"
              className="ops-input"
            />
          </div>
          <div>
            <label htmlFor="svc-env" className="ops-label">
              Environment
            </label>
            <select
              id="svc-env"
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

        <div>
          <label htmlFor="svc-desc" className="ops-label">
            Description
          </label>
          <textarea
            id="svc-desc"
            rows={2}
            value={form.description}
            onChange={handleChange('description')}
            placeholder="Responsibilities, dependencies, and tier notes"
            className="ops-input resize-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="svc-status" className="ops-label">
              Status
            </label>
            <select
              id="svc-status"
              value={form.status}
              onChange={handleChange('status')}
              className="ops-input"
            >
              {SERVICE_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          {isAdmin && (
            <div>
              <label htmlFor="svc-owner" className="ops-label">
                Owner
              </label>
              <select
                id="svc-owner"
                value={form.owner}
                onChange={handleChange('owner')}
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
          <label htmlFor="svc-endpoint" className="ops-label">
            Health endpoint URL
          </label>
          <input
            id="svc-endpoint"
            type="url"
            value={form.endpoint}
            onChange={handleChange('endpoint')}
            placeholder="https://service.internal/health"
            className="ops-input font-mono text-xs"
          />
        </div>

        <div>
          <label htmlFor="svc-repo" className="ops-label">
            Repository URL (optional)
          </label>
          <input
            id="svc-repo"
            type="url"
            value={form.repositoryUrl}
            onChange={handleChange('repositoryUrl')}
            placeholder="https://github.com/org/service"
            className="ops-input font-mono text-xs"
          />
        </div>

        <div>
          <label htmlFor="svc-tags" className="ops-label">
            Tags (comma-separated)
          </label>
          <input
            id="svc-tags"
            value={form.tags}
            onChange={handleChange('tags')}
            placeholder="api, tier-1, payments"
            className="ops-input"
          />
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-subtle pt-4">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={loading}>
            {initialData ? 'Save changes' : 'Register service'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
