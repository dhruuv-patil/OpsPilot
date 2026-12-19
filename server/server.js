import { env, validateEnv } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import app from './app.js';

async function startServer() {
  try {
    validateEnv();
    await connectDatabase(env.mongodbUri);
    console.log('[MongoDB] Connected successfully');

    const server = app.listen(env.port, () => {
      console.log(`[OpsPilot API] Listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[OpsPilot API] Received ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[OpsPilot API] Fatal startup error:', err.message);
    process.exit(1);
  }
}

startServer();
