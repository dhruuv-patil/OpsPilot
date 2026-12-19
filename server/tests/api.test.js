import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { User } from '../models/User.js';

async function registerAgent(overrides = {}) {
  const agent = request.agent(app);
  const payload = {
    name: overrides.name || 'Test Engineer',
    email: overrides.email || `eng-${Date.now()}-${Math.random()}@opspilot.test`,
    password: overrides.password || 'OpsPilot123!',
    role: overrides.role || 'Engineer',
  };
  const res = await agent.post('/api/auth/register').send(payload);
  expect(res.status).toBe(201);
  return { agent, user: res.body.data.user, credentials: payload };
}

async function createAdminAgent() {
  const email = `admin-${Date.now()}-${Math.random()}@opspilot.test`;
  const password = 'AdminOps123!';
  await User.create({ name: 'Site Admin', email, password, role: 'Admin' });
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ email, password });
  expect(res.status).toBe(200);
  return { agent, user: res.body.data.user };
}

describe('OpsPilot REST API', () => {
  describe('Health & Security', () => {
    it('returns ok on /api/health when MongoDB is connected', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.data.database).toBe('connected');
    });

    it('rejects MongoDB operator injection attempts', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: { $ne: '' }, password: 'x' });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('UNSAFE_INPUT');
    });
  });

  describe('Authentication', () => {
    it('registers a user, prevents duplicate email, logs in, and rejects invalid credentials', async () => {
      const agent = request.agent(app);
      const email = 'maya.test@opspilot.local';

      const regRes = await agent.post('/api/auth/register').send({
        name: 'Maya Test',
        email,
        password: 'StrongPassword1',
      });
      expect(regRes.status).toBe(201);
      expect(regRes.body.data.user.email).toBe(email);
      expect(regRes.body.data.user.password).toBeUndefined();
      expect(regRes.headers['set-cookie']).toBeDefined();

      // Cannot self-assign Admin during public registration
      const adminAttempt = await request(app).post('/api/auth/register').send({
        name: 'Fake Admin',
        email: 'fakeadmin@opspilot.local',
        password: 'StrongPassword1',
        role: 'Admin',
      });
      expect(adminAttempt.status).toBe(400);

      // Duplicate email rejected
      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Duplicate',
        email,
        password: 'StrongPassword1',
      });
      expect(dupRes.status).toBe(409);

      // Protected /me succeeds with cookie
      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe(email);

      // Unauthenticated protected route rejected
      const unauthRes = await request(app).get('/api/services');
      expect(unauthRes.status).toBe(401);

      // Invalid credentials rejected
      const badLogin = await request(app).post('/api/auth/login').send({
        email,
        password: 'WrongPassword9',
      });
      expect(badLogin.status).toBe(401);

      // Valid login succeeds
      const goodLogin = await request(app).post('/api/auth/login').send({
        email,
        password: 'StrongPassword1',
      });
      expect(goodLogin.status).toBe(200);
      expect(goodLogin.body.data.user.password).toBeUndefined();
    });
  });

  describe('Services CRUD & Authorization', () => {
    it('supports full service CRUD and enforces ownership & role restrictions', async () => {
      const { agent: eng1 } = await registerAgent({ email: 'eng1@opspilot.test' });
      const { agent: eng2 } = await registerAgent({ email: 'eng2@opspilot.test' });
      const { agent: viewer } = await registerAgent({
        email: 'viewer@opspilot.test',
        role: 'Viewer',
      });
      const { agent: admin } = await createAdminAgent();

      // Viewer cannot create
      const viewerCreate = await viewer.post('/api/services').send({
        name: 'forbidden-svc',
        environment: 'Development',
      });
      expect(viewerCreate.status).toBe(403);

      // Engineer creates service
      const createRes = await eng1.post('/api/services').send({
        name: 'payments-core',
        description: 'Handles card authorization',
        environment: 'Production',
        status: 'Healthy',
        endpoint: 'https://payments.internal/health',
      });
      expect(createRes.status).toBe(201);
      const serviceId = createRes.body.data._id;

      // Read single service
      const getRes = await viewer.get(`/api/services/${serviceId}`);
      expect(getRes.status).toBe(200);
      expect(getRes.body.data.service.name).toBe('payments-core');

      // Non-owner engineer cannot update or delete
      const otherEdit = await eng2
        .put(`/api/services/${serviceId}`)
        .send({ status: 'Degraded' });
      expect(otherEdit.status).toBe(403);

      // Owner can update
      const ownerEdit = await eng1
        .put(`/api/services/${serviceId}`)
        .send({ status: 'Degraded' });
      expect(ownerEdit.status).toBe(200);
      expect(ownerEdit.body.data.status).toBe('Degraded');

      // Admin can delete
      const deleteRes = await admin.delete(`/api/services/${serviceId}`);
      expect(deleteRes.status).toBe(200);

      // Invalid ObjectId returns 400
      const invalidId = await eng1.get('/api/services/not-an-id');
      expect(invalidId.status).toBe(400);
    });
  });

  describe('Deployments lifecycle & rollback', () => {
    it('creates deployment, enforces valid transitions, and creates rollback record', async () => {
      const { agent } = await registerAgent();
      const svcRes = await agent.post('/api/services').send({
        name: 'api-gateway',
        environment: 'Production',
        status: 'Healthy',
      });
      const serviceId = svcRes.body.data._id;

      const depRes = await agent.post('/api/deployments').send({
        serviceId,
        version: 'v1.0.0',
        environment: 'Production',
        releaseNotes: 'Initial release',
      });
      expect(depRes.status).toBe(201);
      expect(depRes.body.data.isSimulated).toBe(true);
      const depId = depRes.body.data._id;

      // Invalid transition Pending -> Successful directly
      const invalid = await agent
        .patch(`/api/deployments/${depId}/status`)
        .send({ status: 'Successful' });
      expect(invalid.status).toBe(400);

      // Valid Pending -> Running -> Successful
      const toRunning = await agent
        .patch(`/api/deployments/${depId}/status`)
        .send({ status: 'Running' });
      expect(toRunning.status).toBe(200);

      const toSuccess = await agent
        .patch(`/api/deployments/${depId}/status`)
        .send({ status: 'Successful' });
      expect(toSuccess.status).toBe(200);
      expect(toSuccess.body.data.completedAt).toBeTruthy();

      // Rollback creates separate rollback record and marks original Rolled Back
      const rollback = await agent
        .post(`/api/deployments/${depId}/rollback`)
        .send({ note: 'Reverting simulated release due to spike' });
      expect(rollback.status).toBe(201);
      expect(rollback.body.data.originalDeployment.status).toBe('Rolled Back');
      expect(rollback.body.data.rollbackRecord.rollbackOf._id).toBe(depId);
    });
  });

  describe('Incidents lifecycle & notes', () => {
    it('creates incident, adds notes, transitions lifecycle, rejects invalid transitions and viewer writes', async () => {
      const { agent: eng } = await registerAgent({ email: 'inc-eng@opspilot.test' });
      const { agent: viewer } = await registerAgent({
        email: 'inc-viewer@opspilot.test',
        role: 'Viewer',
      });

      const svcRes = await eng.post('/api/services').send({
        name: 'orders-service',
        environment: 'Production',
        status: 'Degraded',
      });

      const incRes = await eng.post('/api/incidents').send({
        title: 'Elevated checkout error rate',
        description: 'Seeing intermittent 502 responses from upstream gateway',
        serviceId: svcRes.body.data._id,
        severity: 'Critical',
      });
      expect(incRes.status).toBe(201);
      const incId = incRes.body.data._id;

      // Viewer cannot add note or update status
      const viewerNote = await viewer
        .post(`/api/incidents/${incId}/notes`)
        .send({ content: 'Unauthorized note' });
      expect(viewerNote.status).toBe(403);

      // Engineer adds note
      const noteRes = await eng
        .post(`/api/incidents/${incId}/notes`)
        .send({ content: 'Checked pod memory and gateway logs.' });
      expect(noteRes.status).toBe(201);
      expect(noteRes.body.data.investigationNotes).toHaveLength(1);

      // Invalid transition Open -> Closed directly
      const invalidTrans = await eng
        .patch(`/api/incidents/${incId}/status`)
        .send({ status: 'Closed' });
      expect(invalidTrans.status).toBe(400);

      // Valid Open -> Investigating -> Resolved -> Closed
      await eng.patch(`/api/incidents/${incId}/status`).send({ status: 'Investigating' });
      const resolved = await eng.patch(`/api/incidents/${incId}/status`).send({
        status: 'Resolved',
        resolution: 'Restarted misbehaving edge replica and verified recovery.',
      });
      expect(resolved.status).toBe(200);
      expect(resolved.body.data.resolvedAt).toBeTruthy();
      expect(resolved.body.data.resolutionTimeMs).toBeGreaterThanOrEqual(0);

      const closed = await eng
        .patch(`/api/incidents/${incId}/status`)
        .send({ status: 'Closed' });
      expect(closed.status).toBe(200);
      expect(closed.body.data.closedAt).toBeTruthy();
    });
  });

  describe('Events ingestion, filtering & pagination', () => {
    it('validates ingestion, supports API key ingestion, filters and paginates', async () => {
      const { agent } = await registerAgent();
      const svcRes = await agent.post('/api/services').send({
        name: 'worker-service',
        environment: 'Staging',
        status: 'Healthy',
      });
      const serviceId = svcRes.body.data._id;

      // Reject missing auth
      const unauth = await request(app).post('/api/events/ingest').send({
        serviceId,
        level: 'INFO',
        message: 'Unauthorized event',
      });
      expect(unauth.status).toBe(401);

      // Reject invalid ingestion key
      const badKey = await request(app)
        .post('/api/events/ingest')
        .set('x-ingestion-key', 'wrong-key')
        .send({ serviceId, level: 'INFO', message: 'Bad key event' });
      expect(badKey.status).toBe(401);

      // Valid API key ingestion
      const keyIngest = await request(app)
        .post('/api/events/ingest')
        .set('x-ingestion-key', process.env.EVENT_INGEST_KEY)
        .send({
          serviceId,
          level: 'ERROR',
          source: 'billing-worker',
          message: 'Payment timeout after 3000ms',
          metadata: { orderId: 'ord_123' },
        });
      expect(keyIngest.status).toBe(201);
      expect(keyIngest.body.data.dataSource).toBe('ingested');

      // Session ingestion
      const infoIngest = await agent.post('/api/events/ingest').send({
        serviceId,
        level: 'INFO',
        source: 'health-check',
        message: 'Worker heartbeat OK',
      });
      expect(infoIngest.status).toBe(201);

      // Validation error on bad level
      const badPayload = await agent.post('/api/events/ingest').send({
        serviceId,
        level: 'FATAL',
        message: 'Unsupported level',
      });
      expect(badPayload.status).toBe(400);

      // Filtering & pagination
      const filtered = await agent.get('/api/events?level=ERROR&page=1&limit=1');
      expect(filtered.status).toBe(200);
      expect(filtered.body.data).toHaveLength(1);
      expect(filtered.body.data[0].level).toBe('ERROR');
      expect(filtered.body.meta.total).toBe(1);
    });
  });

  describe('Runbooks CRUD & Dashboard overview', () => {
    it('supports runbook CRUD, ownership enforcement, and persisted dashboard KPIs', async () => {
      const { agent: eng1 } = await registerAgent({ email: 'rb1@opspilot.test' });
      const { agent: eng2 } = await registerAgent({ email: 'rb2@opspilot.test' });

      const svcRes = await eng1.post('/api/services').send({
        name: 'cache-cluster',
        environment: 'Production',
        status: 'Healthy',
      });
      const serviceId = svcRes.body.data._id;

      const createRb = await eng1.post('/api/runbooks').send({
        title: 'Redis Eviction Spike Runbook',
        description: 'Steps to mitigate rapid key eviction under heavy read traffic.',
        category: 'Performance',
        serviceId,
        steps: [
          {
            title: 'Check memory usage',
            instruction: 'Inspect used_memory and maxmemory policy.',
            command: 'redis-cli info memory',
          },
        ],
      });
      expect(createRb.status).toBe(201);
      const rbId = createRb.body.data._id;

      // Another engineer cannot edit
      const denied = await eng2.put(`/api/runbooks/${rbId}`).send({ title: 'Hijacked title' });
      expect(denied.status).toBe(403);

      // Owner updates
      const updated = await eng1
        .put(`/api/runbooks/${rbId}`)
        .send({ title: 'Redis Memory & Eviction Runbook' });
      expect(updated.status).toBe(200);

      // Dashboard overview matches persisted DB counts
      const overview = await eng1.get('/api/dashboard/overview');
      expect(overview.status).toBe(200);
      expect(overview.body.data.kpis.totalServices).toBe(1);
      expect(overview.body.data.kpis.healthyServices).toBe(1);

      // Simulated metrics generation & retrieval
      const gen = await eng1.post('/api/dashboard/metrics/demo');
      expect(gen.status).toBe(200);
      const metrics = await eng1.get('/api/dashboard/metrics?environment=Production');
      expect(metrics.status).toBe(200);
      expect(metrics.body.data.isSimulated).toBe(true);
      expect(metrics.body.data.series.length).toBeGreaterThan(0);

      // Delete runbook
      const del = await eng1.delete(`/api/runbooks/${rbId}`);
      expect(del.status).toBe(200);
    });
  });
});
