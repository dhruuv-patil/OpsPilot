import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { RUNBOOK_CATEGORIES } from '../../utils/format';

const EMPTY_STEP = () => ({
  title: '',
  instruction: '',
  command: '',
  expectedOutcome: '',
});

export function RunbookFormModal({
  open,
  onClose,
  onSubmit,
  services = [],
  initialData = null,
  loading = false,
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Incident Response',
    serviceId: '',
    tags: '',
    steps: [EMPTY_STEP()],
  });

  useEffect(() => {
    if (open) {
      if (initialData) {
        setForm({
          title: initialData.title || '',
          description: initialData.description || '',
          category: initialData.category || 'General',
          serviceId: initialData.serviceId?._id || initialData.serviceId || '',
          tags: (initialData.tags || []).join(', '),
          steps: initialData.steps?.length
            ? initialData.steps.map((s) => ({
                title: s.title || '',
                instruction: s.instruction || '',
                command: s.command || '',
                expectedOutcome: s.expectedOutcome || '',
              }))
            : [EMPTY_STEP()],
        });
      } else {
        setForm({
          title: '',
          description: '',
          category: 'Incident Response',
          serviceId: services[0]?._id || '',
          tags: '',
          steps: [EMPTY_STEP()],
        });
      }
    }
  }, [open, initialData, services]);

  const updateStep = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.map((step, i) => (i === index ? { ...step, [field]: value } : step)),
    }));
  };

  const addStep = () => {
    setForm((prev) => ({ ...prev, steps: [...prev.steps, EMPTY_STEP()] }));
  };

  const removeStep = (index) => {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.length > 1 ? prev.steps.filter((_, i) => i !== index) : prev.steps,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      serviceId: form.serviceId,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 10),
      steps: form.steps.map((s, idx) => ({
        order: idx + 1,
        title: s.title.trim(),
        instruction: s.instruction.trim(),
        command: s.command.trim(),
        expectedOutcome: s.expectedOutcome.trim(),
      })),
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialData ? 'Edit runbook' : 'Create runbook'}
      description="Author structured, repeatable troubleshooting instructions linked to a service."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="rb-title" className="ops-label">
            Title
          </label>
          <input
            id="rb-title"
            required
            minLength={3}
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Database Connection Pool Exhaustion Recovery"
            className="ops-input"
          />
        </div>

        <div>
          <label htmlFor="rb-desc" className="ops-label">
            Description
          </label>
          <textarea
            id="rb-desc"
            required
            rows={2}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="When to use this runbook and expected impact."
            className="ops-input resize-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="rb-service" className="ops-label">
              Associated service
            </label>
            <select
              id="rb-service"
              required
              value={form.serviceId}
              onChange={(e) => setForm((p) => ({ ...p, serviceId: e.target.value }))}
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
            <label htmlFor="rb-cat" className="ops-label">
              Category
            </label>
            <select
              id="rb-cat"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="ops-input"
            >
              {RUNBOOK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="rb-tags" className="ops-label">
            Tags (comma-separated)
          </label>
          <input
            id="rb-tags"
            value={form.tags}
            onChange={(e) => setForm((p) => ({ ...p, tags: e.target.value }))}
            placeholder="db, latency, recovery"
            className="ops-input"
          />
        </div>

        <div className="space-y-3 border-t border-line-subtle pt-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-primary">
              Troubleshooting steps ({form.steps.length})
            </span>
            <Button variant="secondary" size="sm" onClick={addStep}>
              <Plus className="h-3.5 w-3.5" />
              Add step
            </Button>
          </div>

          {form.steps.map((step, idx) => (
            <div
              key={idx}
              className="space-y-2.5 rounded-lg border border-line-subtle bg-canvas/50 p-3.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-neutral-300">
                  Step {idx + 1}
                </span>
                {form.steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStep(idx)}
                    className="rounded p-1 text-ink-muted hover:bg-red-500/10 hover:text-red-400"
                    aria-label={`Remove step ${idx + 1}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <input
                required
                value={step.title}
                onChange={(e) => updateStep(idx, 'title', e.target.value)}
                placeholder="Step title (e.g., Inspect connection count)"
                className="ops-input py-1.5 text-xs"
              />
              <textarea
                required
                rows={2}
                value={step.instruction}
                onChange={(e) => updateStep(idx, 'instruction', e.target.value)}
                placeholder="Clear action instructions for the responding engineer."
                className="ops-input resize-none py-1.5 text-xs"
              />
              <input
                value={step.command}
                onChange={(e) => updateStep(idx, 'command', e.target.value)}
                placeholder="Reference CLI command (optional, documentation only)"
                className="ops-input py-1.5 font-mono text-[11px]"
              />
              <input
                value={step.expectedOutcome}
                onChange={(e) => updateStep(idx, 'expectedOutcome', e.target.value)}
                placeholder="Expected outcome (optional)"
                className="ops-input py-1.5 text-xs"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2.5 border-t border-line-subtle pt-4">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" size="sm" loading={loading}>
            {initialData ? 'Save changes' : 'Create runbook'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
