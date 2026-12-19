import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import net from 'net';
import mongoose from 'mongoose';
import { beforeAll, afterAll, afterEach } from 'vitest';

const MONGOD_CANDIDATES = [
  process.env.MONGOD_PATH,
  '/Users/dhruvpatil/mongodb-macos-aarch64-8.0.12/bin/mongod',
  'mongod',
].filter(Boolean);

function findMongod() {
  for (const bin of MONGOD_CANDIDATES) {
    if (bin === 'mongod' || fs.existsSync(bin)) {
      return bin;
    }
  }
  return null;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

async function waitForPort(port, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const open = await new Promise((resolve) => {
      const socket = new net.Socket();
      socket.setTimeout(300);
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', () => {
        socket.destroy();
        resolve(false);
      });
      socket.once('timeout', () => {
        socket.destroy();
        resolve(false);
      });
      socket.connect(port, '127.0.0.1');
    });
    if (open) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for mongod on port ${port}`);
}

let mongodProc = null;
let tempDbDir = null;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-ephemeral-secret-key-opspilot-1234567890';
  process.env.EVENT_INGEST_KEY = 'test-ingest-key-opspilot-xyz';

  if (process.env.TEST_MONGODB_URI) {
    process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
  } else {
    const mongodBin = findMongod();
    if (!mongodBin) {
      throw new Error('No mongod binary found and TEST_MONGODB_URI is not set.');
    }
    const port = await getFreePort();
    tempDbDir = fs.mkdtempSync(path.join(os.tmpdir(), 'opspilot-test-db-'));
    mongodProc = spawn(
      mongodBin,
      ['--dbpath', tempDbDir, '--port', String(port), '--bind_ip', '127.0.0.1', '--quiet'],
      { stdio: 'ignore' }
    );
    await waitForPort(port);
    process.env.MONGODB_URI = `mongodb://127.0.0.1:${port}/opspilot_test`;
  }

  await mongoose.connect(process.env.MONGODB_URI);
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongodProc) {
    mongodProc.kill('SIGTERM');
    await new Promise((resolve) => {
      mongodProc.once('exit', resolve);
      setTimeout(resolve, 3000);
    });
  }
  if (tempDbDir && fs.existsSync(tempDbDir)) {
    fs.rmSync(tempDbDir, { recursive: true, force: true });
  }
});
