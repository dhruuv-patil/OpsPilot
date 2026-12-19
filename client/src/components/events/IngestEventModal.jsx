import { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ENVIRONMENTS, EVENT_LEVELS } from '../../utils/format';

export function IngestEventModal({ open, onClose, onSubmit, services = [], loading = false }) {
  const [form, setForm] = useState({
    serviceId: '',
    level: 'INFO',
    source: 'console-ingest',
    environment: 'Production',
    message: '',
    metadataText: '{\n  "region": "us-east-1"\n}',
  });
  const [jsonError, setJsonError] = useState('');

  useEffect(() => {
    if (open) {
      setJsonError('');
      setForm({
        serviceId: services[0]?._id || '',
        level: 'INFO',
        source: 'console-ingest',
        environment: services[0]?.environment || 'Production',
        message: '',
        metadataText: '{\n  "region": "us-east-1"\n}',
      });
    }
  }, [open, services]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setJsonError('');
    let metadata = {};
    if (form.metadataText.trim()) {
      try {
        const parsed = JSON.parse(form.metadataText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          setJsonError('Metadata must be a JSON object.');
          return;
        }
        metadata = parsed;
      } catch {
        setJsonError('Enter valid JSON for metadata.');
        return;
      }
    }

    onSubmit({
      serviceId: form.serviceId,
      level: form.level,
      source: form.source.trim(),
      environment: form.environment,
      message: form.message.trim(),
      metadata,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Ingest application event"
      description="Submit a validated log event to POST /api/events/ingest. Messages are stored as passive text."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ev-service" className="ops-label">
              Service
            </label>
            <select
              id="ev-service"
              required
              value={form.serviceId}
              onChange={(e) => setForm((p) => ({ ...p, serviceId: e.target.value }))}
              className="ops-input"
            >
              <option value="">Select service…</option>
              {services.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ev-env" className="ops-label">
              Environment
            </label>
            <select
              id="ev-env"
              value={form.environment}
              onChange={(e) => setForm((p) => ({ ...p, environment: e.target.value }))}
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
            <label htmlFor="ev-level" className="ops-label">
              Severity level
            </label>
            <select
              id="ev-level"
              value={form.level}
              onChange={(e) => setForm((p) => ({ ...p, level: e.target.value }))}
              className="ops-input"
            >
              {EVENT_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ev-source" className="ops-label">
              Source
            </label>
            <input
              id="ev-source"
              required
              value={form.source}
              onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
              placeholder="api-gateway"
              className="ops-input font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label htmlFor="ev-message" className="ops-label">
            Log message
          </label>
          <textarea
            id="ev-message"
            required
            rows={2}
            value={form.message}
            onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            placeholder="Upstream request completed with status 200 in 42ms"
            className="ops-input resize-none font-mono text-xs"
          />
        </div>

        <div>
          <label htmlFor="ev-meta" className="ops-label">
            Structured metadata (JSON)
          </label>
          <textarea
            id="ev-meta"
            rows={4}
            value={form.metadataText}
            onChange={(e) => setForm((p) => ({ ...p, metadataText: e.target.value }))}
            className="ops-input font-mono text-xs"
          />
          {jsonError && <p className="mt-1 text-xs text-red-400">{jsonError}</p>}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-subtle pt-4">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={loading}>
            Ingest event
          </Button>
        </div>
      </form>
    </Modal>
  );
}
