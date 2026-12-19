export function formatRelativeTime(input) {
  if (!input) return '—';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(input) {
  if (!input) return '—';
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function formatDuration(ms) {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '—';
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

export function getInitials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'OP';
}

export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];
export const SERVICE_STATUSES = ['Healthy', 'Degraded', 'Down', 'Unknown'];
export const DEPLOYMENT_STATUSES = ['Pending', 'Running', 'Successful', 'Failed', 'Rolled Back'];
export const DEPLOYMENT_TRANSITIONS = {
  Pending: ['Running', 'Failed'],
  Running: ['Successful', 'Failed'],
  Failed: ['Pending'],
  Successful: ['Rolled Back'],
  'Rolled Back': [],
};
export const INCIDENT_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
export const INCIDENT_STATUSES = ['Open', 'Investigating', 'Identified', 'Resolved', 'Closed'];
export const INCIDENT_TRANSITIONS = {
  Open: ['Investigating', 'Identified', 'Resolved'],
  Investigating: ['Identified', 'Resolved'],
  Identified: ['Investigating', 'Resolved'],
  Resolved: ['Investigating', 'Closed'],
  Closed: [],
};
export const EVENT_LEVELS = ['INFO', 'WARN', 'ERROR', 'DEBUG'];
export const RUNBOOK_CATEGORIES = [
  'Incident Response',
  'Deployment',
  'Database',
  'Networking',
  'Performance',
  'Security',
  'General',
];
