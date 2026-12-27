import { expect, test } from 'bun:test';
import { assertSafeDatabaseUrl } from './assert-safe-database-url';
import { getTestDatabaseUrl } from './test-database';
import { getTestMinioEndpoint } from './test-minio';
import { createTestServerEnv } from './test-server-env';

test('test servers use only the managed database and MinIO instance', () => {
  const env = createTestServerEnv();
  expect(env.DATABASE_URL).toBe(getTestDatabaseUrl());
  expect(env.TEST_MANAGED_DATABASE_URL).toBe(getTestDatabaseUrl());
  expect(env.S3_ENDPOINT).toBe(getTestMinioEndpoint());
  expect(env.S3_ENDPOINT).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  expect(env.OPENAI_API_KEY).toBeUndefined();
  expect(env.GOOGLE_CLIENT_SECRET).toBeUndefined();
});

test('rejects both remote and unmanaged local databases', () => {
  expect(() => assertSafeDatabaseUrl('postgres://db.example.com/prod')).toThrow('non-loopback');
  expect(() => assertSafeDatabaseUrl('postgres://localhost/development')).toThrow(
    'harness-managed',
  );
});
