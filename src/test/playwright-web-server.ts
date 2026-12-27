import { scrubUnsafeTestEnv } from './assert-safe-database-url';
import { applyDefaultTestEnv } from './test-env-defaults';
import { startTestDatabase, stopTestDatabase } from './test-database';
import { startTestMinio, stopTestMinio } from './test-minio';
import { createTestServerEnv } from './test-server-env';

scrubUnsafeTestEnv();
applyDefaultTestEnv();
try {
  await startTestDatabase();
  await startTestMinio();
  const server = Bun.spawn([process.execPath, '--no-env-file', 'run', 'src/server.tsx'], {
    stdout: 'inherit',
    stderr: 'inherit',
    env: createTestServerEnv({ PORT: process.env.PORT ?? '5001' }),
  });
  process.on('SIGTERM', () => server.kill('SIGTERM'));
  process.on('SIGINT', () => server.kill('SIGINT'));
  process.exitCode = await server.exited;
} finally {
  await stopTestMinio();
  await stopTestDatabase();
}
