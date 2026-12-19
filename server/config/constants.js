export const ROLES = Object.freeze(['Admin', 'Engineer', 'Viewer']);

export const ENVIRONMENTS = Object.freeze(['Development', 'Staging', 'Production']);

export const SERVICE_STATUSES = Object.freeze(['Healthy', 'Degraded', 'Down', 'Unknown']);

export const DEPLOYMENT_STATUSES = Object.freeze([
  'Pending',
  'Running',
  'Successful',
  'Failed',
  'Rolled Back',
]);

export const DEPLOYMENT_TRANSITIONS = Object.freeze({
  Pending: ['Running', 'Failed'],
  Running: ['Successful', 'Failed'],
  Failed: ['Pending'],
  Successful: ['Rolled Back'],
  'Rolled Back': [],
});

export const INCIDENT_SEVERITIES = Object.freeze(['Critical', 'High', 'Medium', 'Low']);

export const INCIDENT_STATUSES = Object.freeze([
  'Open',
  'Investigating',
  'Identified',
  'Resolved',
  'Closed',
]);

export const INCIDENT_TRANSITIONS = Object.freeze({
  Open: ['Investigating', 'Identified', 'Resolved'],
  Investigating: ['Identified', 'Resolved'],
  Identified: ['Investigating', 'Resolved'],
  Resolved: ['Investigating', 'Closed'],
  Closed: [],
});

export const EVENT_LEVELS = Object.freeze(['INFO', 'WARN', 'ERROR', 'DEBUG']);

export const RUNBOOK_CATEGORIES = Object.freeze([
  'Incident Response',
  'Deployment',
  'Database',
  'Networking',
  'Performance',
  'Security',
  'General',
]);
