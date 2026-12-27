import { ensureGraphileWorkerSetup } from './lib/graphile-worker-lib';
import { createLogger } from './lib/logger';
import { getPresignedUrlSecret } from './lib/object-store/presigned-url';
import { onShutdown } from './lib/process/on-shutdown';
import { startGraphileWorker } from './lib/start-graphile-worker';
import { createDb } from './shared/db';

/**
 * Standalone Graphile Worker entrypoint.
 *
 * Runs in a separate container so CPU- and memory-heavy normalization jobs
 * (PGlite WASM, tabular parsing, LLM calls) never starve the web server.
 */
async function main() {
  getPresignedUrlSecret();
  const logger = createLogger().child('Worker');

  logger.info('Process info', {
    bun_version: Bun.version,
    pid: process.pid,
    node_env: process.env.NODE_ENV ?? 'development',
    hostname: process.env.HOSTNAME,
  });

  const db = await createDb({ logger });

  await ensureGraphileWorkerSetup({ db, logger });

  const worker = await startGraphileWorker({ logger, db });

  onShutdown(logger, async () => {
    await worker.stop();
  });

  logger.info('Worker process ready and waiting for jobs');

  await worker.promise;
}

main().catch((error) => {
  console.error('Failed to start worker:', error);
  process.exit(1);
});
