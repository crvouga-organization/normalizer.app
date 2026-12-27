#!/usr/bin/env bun

import { createTestServerEnv } from '../src/test/test-server-env';
import { scrubUnsafeTestEnv } from '../src/test/assert-safe-database-url';
import { applyDefaultTestEnv } from '../src/test/test-env-defaults';
import {
  removeTestDatabaseUrlFile,
  startTestDatabase,
  stopTestDatabase,
  writeTestDatabaseUrlFile,
} from '../src/test/test-database';
import {
  removeTestMinioEndpointFile,
  startTestMinio,
  stopTestMinio,
  writeTestMinioEndpointFile,
} from '../src/test/test-minio';

const args = process.argv.slice(2);
const live = args[0] === '--live-openai';
const apiKey = live ? process.env.OPENAI_API_KEY : undefined;
if (live && !apiKey?.trim()) throw new Error('Live tests require OPENAI_API_KEY');
delete process.env.OPENAI_API_KEY;
scrubUnsafeTestEnv();
applyDefaultTestEnv();

let cleaned = false;

async function cleanup(): Promise<void> {
  if (cleaned) {
    return;
  }
  cleaned = true;
  await removeTestDatabaseUrlFile();
  await removeTestMinioEndpointFile();
  await stopTestDatabase();
  await stopTestMinio();
}

function onSignal(code: number): void {
  void cleanup().finally(() => process.exit(code));
}

process.on('SIGINT', () => onSignal(130));
process.on('SIGTERM', () => onSignal(143));

let exitCode: number;
try {
  await startTestDatabase();
  await startTestMinio();
  await writeTestDatabaseUrlFile();
  await writeTestMinioEndpointFile();

  const tests = live ? ['src/lib/llm/llm.test.ts'] : args;
  const proc = Bun.spawn([process.execPath, '--no-env-file', 'test', ...tests], {
    stdout: 'inherit',
    stderr: 'inherit',
    stdin: 'inherit',
    env: createTestServerEnv(apiKey ? { OPENAI_API_KEY: apiKey } : {}),
  });
  exitCode = await proc.exited;
} finally {
  await cleanup();
}
process.exit(exitCode);
