import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { Service } from '../models/Service.js';
import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Event } from '../models/Event.js';
import { Runbook } from '../models/Runbook.js';
import { AuditLog } from '../models/AuditLog.js';
import { seedSimulatedMetrics } from '../services/telemetry.service.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;
const RESET = process.argv.includes('--reset');

function requireSeedEnv(key) {
  const value = process.env[key];
  if (!value || !value.trim()) {
    throw new Error(
      `Missing required environment variable ${key}. Configure local seed credentials in server/.env before running npm run seed.`
    );
  }
  return value.trim();
}

async function seed() {
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI in server/.env');
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run demo seed script in production mode.');
  }

  const adminEmail = requireSeedEnv('SEED_ADMIN_EMAIL').toLowerCase();
  const adminPassword = requireSeedEnv('SEED_ADMIN_PASSWORD');
  const engineerEmail = requireSeedEnv('SEED_ENGINEER_EMAIL').toLowerCase();
  const engineerPassword = requireSeedEnv('SEED_ENGINEER_PASSWORD');
  const viewerEmail = requireSeedEnv('SEED_VIEWER_EMAIL').toLowerCase();
  const viewerPassword = requireSeedEnv('SEED_VIEWER_PASSWORD');

  await connectDatabase(MONGODB_URI);
  console.log('[Seed] Connected to MongoDB');

  if (RESET) {
    await Promise.all([
      User.deleteMany({}),
      Service.deleteMany({}),
      Deployment.deleteMany({}),
      Incident.deleteMany({}),
      Event.deleteMany({}),
      Runbook.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
    console.log('[Seed] Cleared existing collections (--reset)');
  }

  const upsertUser = async ({ name, email, password, role, title, team }) => {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, password, role, title, team });
      console.log(`[Seed] Created ${role} user: ${email}`);
    } else {
      console.log(`[Seed] Found existing ${role} user: ${email}`);
    }
    return user;
  };

  const admin = await upsertUser({
    name: 'Aarav Kulkarni',
    email: adminEmail,
    password: adminPassword,
    role: 'Admin',
    title: 'VP of Platform Operations',
    team: 'SRE Core',
  });
  const engineer = await upsertUser({
    name: 'Maya Deshmukh',
    email: engineerEmail,
    password: engineerPassword,
    role: 'Engineer',
    title: 'Senior DevOps Engineer',
    team: 'Cloud Infrastructure',
  });
  const viewer = await upsertUser({
    name: 'Rohan Mehta',
    email: viewerEmail,
    password: viewerPassword,
    role: 'Viewer',
    title: 'Engineering Manager',
    team: 'Product Delivery',
  });

  const existingServices = await Service.countDocuments();
  if (existingServices > 0 && !RESET) {
    await seedSimulatedMetrics({ force: false });
    console.log('[Seed] Demo records already present. Pass --reset to recreate them.');
    await disconnectDatabase();
    return;
  }

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

  // 5 Services
  const services = await Service.insertMany([
    {
      name: 'api-gateway',
      description: 'Primary edge routing, JWT validation, and request rate-limiting layer.',
      environment: 'Production',
      owner: admin._id,
      status: 'Healthy',
      endpoint: 'https://api.demo.opspilot.local/v1',
      repositoryUrl: 'https://github.com/opspilot-demo/api-gateway',
      tags: ['edge', 'gateway', 'critical'],
      isDemo: true,
      createdAt: hoursAgo(240),
    },
    {
      name: 'billing-service',
      description: 'Invoice orchestration, subscription lifecycle, and payment webhook consumer.',
      environment: 'Production',
      owner: engineer._id,
      status: 'Degraded',
      endpoint: 'https://billing.demo.opspilot.local',
      repositoryUrl: 'https://github.com/opspilot-demo/billing-service',
      tags: ['payments', 'webhooks', 'tier-1'],
      isDemo: true,
      createdAt: hoursAgo(220),
    },
    {
      name: 'notification-worker',
      description: 'Async email, Slack, and webhook dispatch worker backed by message queue.',
      environment: 'Production',
      owner: engineer._id,
      status: 'Down',
      endpoint: 'https://notify.demo.opspilot.local',
      repositoryUrl: 'https://github.com/opspilot-demo/notification-worker',
      tags: ['worker', 'queue', 'alerts'],
      isDemo: true,
      createdAt: hoursAgo(190),
    },
    {
      name: 'analytics-pipeline',
      description: 'Batch event aggregation and daily operational report builder.',
      environment: 'Staging',
      owner: admin._id,
      status: 'Healthy',
      endpoint: 'https://analytics-stg.demo.opspilot.local',
      repositoryUrl: 'https://github.com/opspilot-demo/analytics-pipeline',
      tags: ['analytics', 'etl', 'staging'],
      isDemo: true,
      createdAt: hoursAgo(160),
    },
    {
      name: 'auth-sandbox',
      description: 'Experimental SSO/OIDC testbed and token rotation playground.',
      environment: 'Development',
      owner: engineer._id,
      status: 'Healthy',
      endpoint: 'https://auth-dev.demo.opspilot.local',
      repositoryUrl: 'https://github.com/opspilot-demo/auth-sandbox',
      tags: ['identity', 'dev', 'oauth'],
      isDemo: true,
      createdAt: hoursAgo(120),
    },
  ]);

  const [apiGateway, billing, notifyWorker, analytics, authSandbox] = services;

  // 5 Runbooks
  const runbooks = await Runbook.insertMany([
    {
      title: 'API Gateway High Latency Mitigation',
      description: 'Step-by-step triage procedure when p95 latency exceeds 350ms on edge gateway.',
      category: 'Performance',
      serviceId: apiGateway._id,
      createdBy: admin._id,
      tags: ['latency', 'gateway', 'p95'],
      isDemo: true,
      steps: [
        {
          order: 1,
          title: 'Inspect upstream error rates',
          instruction: 'Filter Event Logs for ERROR entries on api-gateway over the past 30 minutes.',
          command: 'curl -s "$GATEWAY_URL/metrics" | grep upstream_latency',
          expectedOutcome: 'Identify which upstream service is contributing the latency spike.',
        },
        {
          order: 2,
          title: 'Check connection pool saturation',
          instruction: 'Verify active keep-alive sockets and pending request queue depth.',
          command: 'kubectl top pods -l app=api-gateway',
          expectedOutcome: 'Confirm CPU/memory headroom or detect saturated pods.',
        },
        {
          order: 3,
          title: 'Scale replica set or enable fallback cache',
          instruction: 'Increase gateway replicas by 2 units or toggle stale-while-revalidate headers.',
          command: 'kubectl scale deployment/api-gateway --replicas=6',
          expectedOutcome: 'p95 latency returns below 180ms within 5 minutes.',
        },
      ],
    },
    {
      title: 'Billing Webhook Backlog Recovery',
      description: 'Recover delayed payment webhooks and reconcile missed invoice state updates.',
      category: 'Database',
      serviceId: billing._id,
      createdBy: engineer._id,
      tags: ['billing', 'webhooks', 'dead-letter'],
      isDemo: true,
      steps: [
        {
          order: 1,
          title: 'Check dead-letter queue depth',
          instruction: 'Measure unprocessed webhook events and isolate repeating payload errors.',
          command: 'node scripts/check-dlq.js --queue=billing-webhooks',
          expectedOutcome: 'Exact count of failed webhook deliveries identified.',
        },
        {
          order: 2,
          title: 'Replay failed jobs safely',
          instruction: 'Confirm idempotency key checks are active before replaying DLQ batches.',
          command: 'node scripts/replay-dlq.js --batch-size=50 --dry-run',
          expectedOutcome: 'Dry-run confirms zero duplicate charge attempts.',
        },
        {
          order: 3,
          title: 'Validate billing reconciliation',
          instruction: 'Cross-check recent ledger totals against payment provider export.',
          command: 'node scripts/reconcile-invoices.js --window=6h',
          expectedOutcome: 'Zero discrepant invoice records reported.',
        },
      ],
    },
    {
      title: 'Notification Worker CrashLoop Recovery',
      description: 'Diagnose and restore notification-worker when queue consumers stop heartbeating.',
      category: 'Incident Response',
      serviceId: notifyWorker._id,
      createdBy: engineer._id,
      tags: ['worker', 'queue', 'outage'],
      isDemo: true,
      steps: [
        {
          order: 1,
          title: 'Inspect latest fatal stack traces',
          instruction: 'Review ERROR logs from notification-worker to rule out malformed message payloads.',
          command: 'kubectl logs -l app=notification-worker --tail=100 --previous',
          expectedOutcome: 'Root exception class and failing commit identified.',
        },
        {
          order: 2,
          title: 'Verify broker connectivity',
          instruction: 'Check TLS certificates, credentials expiry, and DNS resolution to the queue broker.',
          command: 'nc -zv queue-broker.internal 5671',
          expectedOutcome: 'TCP handshake succeeds without timeout.',
        },
        {
          order: 3,
          title: 'Roll back if tied to recent release',
          instruction: 'Trigger a rollback record in OpsPilot Deployments and verify worker stability.',
          command: 'kubectl rollout undo deployment/notification-worker',
          expectedOutcome: 'Consumer heartbeats resume and backlog drains steadily.',
        },
      ],
    },
    {
      title: 'Analytics Staging Pipeline Reset',
      description: 'Clear stuck ETL checkpoints and safely re-run staging batch aggregations.',
      category: 'Deployment',
      serviceId: analytics._id,
      createdBy: admin._id,
      tags: ['etl', 'staging', 'checkpoints'],
      isDemo: true,
      steps: [
        {
          order: 1,
          title: 'Pause scheduled trigger',
          instruction: 'Disable cron scheduling briefly to prevent overlapping backfill workers.',
          command: 'opspilot-cli job pause analytics-hourly --env=staging',
          expectedOutcome: 'No active ETL runs remain in progress.',
        },
        {
          order: 2,
          title: 'Re-run targeted partition',
          instruction: 'Execute idempotent aggregation for the affected UTC hour range.',
          command: 'node jobs/aggregate.js --env=staging --since=2h',
          expectedOutcome: 'Staging charts match expected record counts.',
        },
      ],
    },
    {
      title: 'Auth Token Rotation Checklist',
      description: 'Standard operating procedure for rotating JWT signing keys with zero downtime.',
      category: 'Security',
      serviceId: authSandbox._id,
      createdBy: engineer._id,
      tags: ['jwt', 'security', 'rotation'],
      isDemo: true,
      steps: [
        {
          order: 1,
          title: 'Generate new signing key',
          instruction: 'Create a cryptographically secure 256-bit secret outside version control.',
          command: 'node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"',
          expectedOutcome: 'New key stored securely in secrets manager.',
        },
        {
          order: 2,
          title: 'Verify backward-compatible validation',
          instruction: 'Confirm active sessions authenticate cleanly during dual-key grace window.',
          command: 'npm test -- auth.rotation',
          expectedOutcome: 'All token verification tests pass before retiring old key.',
        },
      ],
    },
  ]);

  // 10 Deployments
  const deployments = await Deployment.insertMany([
    {
      serviceId: apiGateway._id,
      version: 'v2.14.0',
      environment: 'Production',
      status: 'Successful',
      triggeredBy: admin._id,
      startedAt: hoursAgo(2),
      completedAt: minsAgo(112),
      releaseNotes: 'Reduced JWT middleware allocations and tuned rate-limiter burst windows.',
      isSimulated: true,
      createdAt: hoursAgo(2),
      statusHistory: [
        { status: 'Pending', changedBy: admin._id, note: 'Queued simulated release', changedAt: hoursAgo(2) },
        { status: 'Running', changedBy: admin._id, note: 'Canary stage started', changedAt: minsAgo(118) },
        { status: 'Successful', changedBy: admin._id, note: 'Completed cleanly', changedAt: minsAgo(112) },
      ],
    },
    {
      serviceId: billing._id,
      version: 'v1.9.3',
      environment: 'Production',
      status: 'Rolled Back',
      triggeredBy: engineer._id,
      startedAt: hoursAgo(6),
      completedAt: hoursAgo(5),
      releaseNotes: 'Webhook retry concurrency bump caused DB lock contention.',
      isSimulated: true,
      createdAt: hoursAgo(6),
      statusHistory: [
        { status: 'Pending', changedBy: engineer._id, note: 'Release queued', changedAt: hoursAgo(6) },
        { status: 'Successful', changedBy: engineer._id, note: 'Promoted to 100%', changedAt: minsAgo(345) },
        { status: 'Rolled Back', changedBy: admin._id, note: 'Rolled back after latency spike', changedAt: hoursAgo(5) },
      ],
    },
    {
      serviceId: notifyWorker._id,
      version: 'v3.2.1',
      environment: 'Production',
      status: 'Failed',
      triggeredBy: engineer._id,
      startedAt: minsAgo(95),
      completedAt: minsAgo(88),
      releaseNotes: 'Attempted upgrade of queue client library; handshake timeout during startup.',
      isSimulated: true,
      createdAt: minsAgo(95),
      statusHistory: [
        { status: 'Pending', changedBy: engineer._id, note: 'Queued simulated release', changedAt: minsAgo(95) },
        { status: 'Running', changedBy: engineer._id, note: 'Startup probe initiated', changedAt: minsAgo(92) },
        { status: 'Failed', changedBy: engineer._id, note: 'Health check failed on broker auth', changedAt: minsAgo(88) },
      ],
    },
    {
      serviceId: analytics._id,
      version: 'v1.4.0-rc2',
      environment: 'Staging',
      status: 'Running',
      triggeredBy: admin._id,
      startedAt: minsAgo(18),
      releaseNotes: 'New rolling p99 aggregation window and memory optimization.',
      isSimulated: true,
      createdAt: minsAgo(18),
      statusHistory: [
        { status: 'Pending', changedBy: admin._id, note: 'Queued for staging', changedAt: minsAgo(18) },
        { status: 'Running', changedBy: admin._id, note: 'Deploying containers (simulated)', changedAt: minsAgo(14) },
      ],
    },
    {
      serviceId: authSandbox._id,
      version: 'v0.8.5',
      environment: 'Development',
      status: 'Pending',
      triggeredBy: engineer._id,
      startedAt: minsAgo(8),
      releaseNotes: 'Testing PKCE refresh flow enhancements in sandbox.',
      isSimulated: true,
      createdAt: minsAgo(8),
      statusHistory: [
        { status: 'Pending', changedBy: engineer._id, note: 'Awaiting simulated promotion', changedAt: minsAgo(8) },
      ],
    },
    {
      serviceId: apiGateway._id,
      version: 'v2.13.4',
      environment: 'Production',
      status: 'Successful',
      triggeredBy: admin._id,
      startedAt: hoursAgo(26),
      completedAt: hoursAgo(25.8),
      releaseNotes: 'Patched CORS preflight cache duration header.',
      isSimulated: true,
      createdAt: hoursAgo(26),
    },
    {
      serviceId: billing._id,
      version: 'v1.9.2',
      environment: 'Production',
      status: 'Successful',
      triggeredBy: engineer._id,
      startedAt: hoursAgo(32),
      completedAt: hoursAgo(31.7),
      releaseNotes: 'Stable billing webhook baseline prior to v1.9.3.',
      isSimulated: true,
      createdAt: hoursAgo(32),
    },
    {
      serviceId: analytics._id,
      version: 'v1.3.9',
      environment: 'Staging',
      status: 'Successful',
      triggeredBy: viewer._id,
      startedAt: hoursAgo(44),
      completedAt: hoursAgo(43.8),
      releaseNotes: 'Added CSV export checksum verification.',
      isSimulated: true,
      createdAt: hoursAgo(44),
    },
    {
      serviceId: authSandbox._id,
      version: 'v0.8.4',
      environment: 'Development',
      status: 'Successful',
      triggeredBy: engineer._id,
      startedAt: hoursAgo(50),
      completedAt: hoursAgo(49.8),
      releaseNotes: 'Refactored session cookie SameSite defaults.',
      isSimulated: true,
      createdAt: hoursAgo(50),
    },
    {
      serviceId: notifyWorker._id,
      version: 'v3.2.0',
      environment: 'Production',
      status: 'Successful',
      triggeredBy: admin._id,
      startedAt: hoursAgo(72),
      completedAt: hoursAgo(71.8),
      releaseNotes: 'Added structured delivery latency logging.',
      isSimulated: true,
      createdAt: hoursAgo(72),
    },
  ]);

  // 6 Incidents
  await Incident.insertMany([
    {
      title: 'Notification worker queue consumer outage',
      description:
        'Following simulated deployment v3.2.1, notification-worker failed broker TLS authentication and stopped draining alert messages.',
      serviceId: notifyWorker._id,
      environment: 'Production',
      severity: 'Critical',
      status: 'Investigating',
      assignedTo: engineer._id,
      createdBy: admin._id,
      linkedRunbooks: [runbooks[2]._id],
      isDemo: true,
      createdAt: minsAgo(84),
      investigationNotes: [
        {
          author: engineer._id,
          authorName: engineer.name,
          content: 'Confirmed broker TLS endpoint is reachable via nc. Suspecting upgraded client cipher defaults.',
          createdAt: minsAgo(62),
        },
        {
          author: admin._id,
          authorName: admin.name,
          content: 'Prepared fallback rollback plan to v3.2.0 once staging sanity check completes.',
          createdAt: minsAgo(35),
        },
      ],
      timeline: [
        { fromStatus: null, toStatus: 'Open', changedBy: admin._id, changedByName: admin.name, note: 'Alert triggered by failed release check', changedAt: minsAgo(84) },
        { fromStatus: 'Open', toStatus: 'Investigating', changedBy: engineer._id, changedByName: engineer.name, note: 'Engineer acknowledged and began triage', changedAt: minsAgo(75) },
      ],
    },
    {
      title: 'Billing webhook processing latency spike',
      description:
        'Invoice webhook backlog exceeded 400 queued messages after concurrent retry worker update increased database lock wait times.',
      serviceId: billing._id,
      environment: 'Production',
      severity: 'High',
      status: 'Identified',
      assignedTo: engineer._id,
      createdBy: engineer._id,
      linkedRunbooks: [runbooks[1]._id],
      isDemo: true,
      createdAt: hoursAgo(5),
      investigationNotes: [
        {
          author: engineer._id,
          authorName: engineer.name,
          content: 'Identified lock contention on invoice_id index during burst retries. Rollback record logged.',
          createdAt: hoursAgo(4.2),
        },
      ],
      timeline: [
        { fromStatus: null, toStatus: 'Open', changedBy: engineer._id, changedByName: engineer.name, note: 'Backlog alert fired', changedAt: hoursAgo(5) },
        { fromStatus: 'Open', toStatus: 'Investigating', changedBy: engineer._id, changedByName: engineer.name, note: 'Checking DLQ metrics', changedAt: hoursAgo(4.7) },
        { fromStatus: 'Investigating', toStatus: 'Identified', changedBy: engineer._id, changedByName: engineer.name, note: 'Root cause isolated to v1.9.3 retry pool', changedAt: hoursAgo(4.2) },
      ],
    },
    {
      title: 'Elevated 502 responses on API Gateway edge',
      description:
        'Brief spike in upstream gateway timeouts during regional traffic shift; auto-recovered after connection pool rebalance.',
      serviceId: apiGateway._id,
      environment: 'Production',
      severity: 'High',
      status: 'Resolved',
      assignedTo: admin._id,
      createdBy: admin._id,
      resolution: 'Increased keep-alive pool limit and scaled gateway replicas from 4 to 6.',
      linkedRunbooks: [runbooks[0]._id],
      isDemo: true,
      createdAt: hoursAgo(19),
      resolvedAt: hoursAgo(18.2),
      timeline: [
        { fromStatus: null, toStatus: 'Open', changedBy: admin._id, changedByName: admin.name, note: '502 rate crossed 1.5%', changedAt: hoursAgo(19) },
        { fromStatus: 'Open', toStatus: 'Resolved', changedBy: admin._id, changedByName: admin.name, note: 'Replicas scaled; errors returned to baseline', changedAt: hoursAgo(18.2) },
      ],
    },
    {
      title: 'Staging analytics hourly job timeout',
      description: 'Partition aggregation job exceeded 10-minute budget on synthetic load spike.',
      serviceId: analytics._id,
      environment: 'Staging',
      severity: 'Medium',
      status: 'Open',
      assignedTo: null,
      createdBy: admin._id,
      linkedRunbooks: [runbooks[3]._id],
      isDemo: true,
      createdAt: hoursAgo(3),
      timeline: [
        { fromStatus: null, toStatus: 'Open', changedBy: admin._id, changedByName: admin.name, note: 'Logged from staging scheduler', changedAt: hoursAgo(3) },
      ],
    },
    {
      title: 'Dev SSO callback redirect mismatch',
      description: 'Local OAuth test configuration rejected port 5173 redirect URI.',
      serviceId: authSandbox._id,
      environment: 'Development',
      severity: 'Low',
      status: 'Closed',
      assignedTo: engineer._id,
      createdBy: engineer._id,
      resolution: 'Updated allowed redirect allowlist in sandbox environment config.',
      linkedRunbooks: [runbooks[4]._id],
      isDemo: true,
      createdAt: hoursAgo(48),
      resolvedAt: hoursAgo(47.1),
      closedAt: hoursAgo(46),
      timeline: [
        { fromStatus: null, toStatus: 'Open', changedBy: engineer._id, changedByName: engineer.name, note: 'Reported during dev QA', changedAt: hoursAgo(48) },
        { fromStatus: 'Open', toStatus: 'Resolved', changedBy: engineer._id, changedByName: engineer.name, note: 'Config updated', changedAt: hoursAgo(47.1) },
        { fromStatus: 'Resolved', toStatus: 'Closed', changedBy: admin._id, changedByName: admin.name, note: 'Verified fixed', changedAt: hoursAgo(46) },
      ],
    },
    {
      title: 'Gateway TLS certificate renewal warning',
      description: 'Simulated expiration monitor flagged staging wildcard cert renewing within 14 days.',
      serviceId: apiGateway._id,
      environment: 'Staging',
      severity: 'Medium',
      status: 'Resolved',
      assignedTo: admin._id,
      createdBy: engineer._id,
      resolution: 'Renewed staging certificate via automated ACME workflow.',
      linkedRunbooks: [],
      isDemo: true,
      createdAt: hoursAgo(70),
      resolvedAt: hoursAgo(68.5),
      timeline: [
        { fromStatus: null, toStatus: 'Open', changedBy: engineer._id, changedByName: engineer.name, note: 'Cert monitor warning', changedAt: hoursAgo(70) },
        { fromStatus: 'Open', toStatus: 'Resolved', changedBy: admin._id, changedByName: admin.name, note: 'Cert renewed cleanly', changedAt: hoursAgo(68.5) },
      ],
    },
  ]);

  // 30 Events (explicitly tagged dataSource: 'simulated-demo')
  const eventTemplates = [
    [notifyWorker, 'ERROR', 'Queue broker TLS handshake failed: ECONNRESET after 5000ms', 'worker-runtime', 12, { retries: 5, broker: 'queue-broker.internal:5671' }],
    [notifyWorker, 'ERROR', 'Failed to deliver 14 webhook alert notifications (consumer offline)', 'alert-dispatcher', 20, { droppedCount: 14, channel: 'slack' }],
    [billing, 'WARN', 'Webhook DLQ depth crossed warning threshold (412 pending messages)', 'billing-monitor', 28, { queueDepth: 412, threshold: 250 }],
    [apiGateway, 'INFO', 'Completed simulated release v2.14.0 health verification (100% healthy)', 'deploy-controller', 40, { version: 'v2.14.0', p95Ms: 118 }],
    [analytics, 'INFO', 'Staging ETL job started for UTC partition 2026-12-19T08:00Z', 'etl-scheduler', 46, { batchSize: 12500 }],
    [notifyWorker, 'WARN', 'Consumer heartbeat missing for worker pod notify-7b8d9f', 'k8s-probe', 55, { missedBeats: 6 }],
    [billing, 'ERROR', 'Database lock wait timeout while updating invoice #INV-49201', 'pg-pool', 68, { waitMs: 3200, invoiceRef: 'INV-49201' }],
    [apiGateway, 'DEBUG', 'Rate limiter evicted 342 expired sliding window buckets', 'rate-limiter', 76, { evicted: 342 }],
    [authSandbox, 'INFO', 'OIDC discovery metadata refreshed successfully', 'auth-client', 82, { issuer: 'sandbox.opspilot.local' }],
    [notifyWorker, 'ERROR', 'Startup probe exited with status 1 during v3.2.1 rollout', 'deployment-simulator', 88, { version: 'v3.2.1', simulated: true }],
    [apiGateway, 'INFO', 'Upstream pool warmed with 24 persistent HTTP/2 connections', 'edge-proxy', 105, { activeConns: 24 }],
    [billing, 'INFO', 'Stripe webhook signature verification latency nominal (4.2ms)', 'webhook-handler', 118, { avgMs: 4.2 }],
    [analytics, 'WARN', 'Query execution approached 9s threshold in staging warehouse', 'query-runner', 142, { durationMs: 8910 }],
    [apiGateway, 'INFO', 'JWT public key cache hit ratio at 99.94%', 'auth-middleware', 165, { hitRatio: 0.9994 }],
    [authSandbox, 'DEBUG', 'Issued sandbox test access token (exp=3600s)', 'token-service', 190, { scope: 'read:services' }],
    [billing, 'WARN', 'Retry backoff triggered for webhook delivery wh_demo_8821', 'retry-worker', 220, { attempt: 3, nextDelaySec: 45 }],
    [notifyWorker, 'INFO', 'Email template cache preloaded (18 templates)', 'mailer', 250, { templates: 18 }],
    [apiGateway, 'WARN', 'Sudden burst from client subnet 198.51.100.0/24 throttled', 'rate-limiter', 295, { blockedCount: 19 }],
    [billing, 'INFO', 'Simulated rollback record confirmed for release v1.9.3', 'deployment-simulator', 310, { rollbackFrom: 'v1.9.3', simulated: true }],
    [analytics, 'ERROR', 'Partition 2026-12-19T06:00Z exceeded max timeout (600s)', 'etl-worker', 340, { timeoutSec: 600 }],
    [apiGateway, 'INFO', 'Rebalanced ingress targets across 6 active replicas', 'ingress-ctrl', 420, { replicas: 6 }],
    [authSandbox, 'WARN', 'Deprecated OAuth scope requested by dev client', 'oauth-guard', 480, { scope: 'legacy:all' }],
    [notifyWorker, 'INFO', 'Delivered daily operational digest to 12 subscribers', 'digest-job', 560, { recipients: 12 }],
    [billing, 'INFO', 'Scheduled nightly invoice summary completed cleanly', 'billing-cron', 620, { invoicesProcessed: 842 }],
    [analytics, 'DEBUG', 'Memory garbage collection pause completed in 14ms', 'node-runtime', 700, { pauseMs: 14 }],
    [apiGateway, 'INFO', 'CORS policy reload applied with 3 allowed origins', 'config-sync', 780, { origins: 3 }],
    [notifyWorker, 'DEBUG', 'Queue prefetch count set to 20 messages per worker', 'queue-client', 840, { prefetch: 20 }],
    [authSandbox, 'INFO', 'Sandbox seed schema verified on startup', 'bootstrap', 920, { tables: 4 }],
    [billing, 'INFO', 'Payment provider health check returned 200 OK', 'synthetic-check', 1020, { latencyMs: 112 }],
    [apiGateway, 'INFO', 'TLS 1.3 handshake metrics within SLA target', 'edge-proxy', 1140, { p99Ms: 38 }],
  ];

  await Event.insertMany(
    eventTemplates.map(([svc, level, message, source, agoMins, metadata]) => ({
      serviceId: svc._id,
      level,
      message,
      source,
      timestamp: minsAgo(agoMins),
      metadata,
      environment: svc.environment,
      dataSource: 'simulated-demo',
    }))
  );

  // Simulated 24h metrics
  const metricCount = await seedSimulatedMetrics({ force: true });

  // Audit entries
  await AuditLog.insertMany([
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'DEMO_SEED_INITIALIZED',
      resourceType: 'Telemetry',
      resourceName: 'demo-dataset',
      summary: 'Initialized clearly labeled OpsPilot demo dataset (5 services, 10 deployments, 6 incidents, 30 events, 5 runbooks).',
      metadata: { metricSnapshots: metricCount, simulated: true },
      createdAt: minsAgo(15),
    },
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'DEPLOYMENT_STATUS_CHANGED',
      resourceType: 'Deployment',
      resourceId: deployments[0]._id,
      resourceName: 'api-gateway@v2.14.0',
      environment: 'Production',
      summary: 'Transitioned simulated deployment v2.14.0 to Successful.',
      metadata: { isSimulated: true },
      createdAt: minsAgo(112),
    },
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'DEPLOYMENT_ROLLED_BACK',
      resourceType: 'Deployment',
      resourceId: deployments[1]._id,
      resourceName: 'billing-service@v1.9.3',
      environment: 'Production',
      summary: 'Recorded simulated rollback for billing-service@v1.9.3.',
      metadata: { isSimulated: true },
      createdAt: hoursAgo(5),
    },
  ]);

  console.log('[Seed] Done:');
  console.log('  - Users: 3 (Admin, Engineer, Viewer)');
  console.log(`  - Services: ${services.length}`);
  console.log(`  - Deployments: ${deployments.length}`);
  console.log('  - Incidents: 6');
  console.log(`  - Events: ${eventTemplates.length}`);
  console.log(`  - Runbooks: ${runbooks.length}`);
  console.log(`  - Simulated Metric Snapshots: ${metricCount}`);

  await disconnectDatabase();
}

seed()
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('[Seed] Failed:', err.message);
    if (mongoose.connection.readyState !== 0) {
      await disconnectDatabase();
    }
    process.exit(1);
  });
