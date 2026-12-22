#!/usr/bin/env node
import path from 'node:path';
import { createCloudControlPlane } from './control-plane.js';

export async function startCloudServer(): Promise<void> {
  const serverModule = (await import('local-lite-server')) as any;
  const { createDatabase, createHttpServer, loadSettings } = serverModule;
  const databasePath = path.resolve(
    process.env.LOCAL_LITE_CLOUD_DB_PATH || './local-lite-cloud.sqlite',
  );
  const adminToken =
    process.env.LOCAL_LITE_CLOUD_ADMIN_TOKEN || 'local-cloud-bootstrap-token';
  const settings = loadSettings({
    ...process.env,
    DB_DIALECT: process.env.DB_DIALECT || 'sqlite',
    DB_PATH: databasePath,
    SERVER_API_KEY: adminToken,
  });
  const requireAuth = process.env.LOCAL_LITE_CLOUD_AUTH !== 'false';
  const port = Number(process.env.LOCAL_LITE_CLOUD_PORT || 8787);
  const host = process.env.LOCAL_LITE_CLOUD_HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Invalid LOCAL_LITE_CLOUD_PORT: ${port}`);
  }

  const database = await createDatabase(settings);
  const cloud = createCloudControlPlane({
    db: database.executor,
    adminToken,
    requireAuth,
  });
  await cloud.initialize();
  const server = createHttpServer(cloud);

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });
  console.log(`[local-lite-cloud] database: ${databasePath}`);
  console.log(`[local-lite-cloud] listening on http://${host}:${port}`);

  const shutdown = async () => {
    server.close();
    await database.close();
  };
  process.once('SIGINT', () => void shutdown().finally(() => process.exit(0)));
  process.once('SIGTERM', () => void shutdown().finally(() => process.exit(0)));
}

if (process.argv[2] === 'start') {
  startCloudServer().catch((error) => {
    console.error('[local-lite-cloud] failed to start:', error);
    process.exitCode = 1;
  });
}
