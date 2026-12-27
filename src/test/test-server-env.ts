import { getTestDatabaseUrl } from './test-database';
import { DEFAULT_TEST_S3_ENV, TEST_SIGNING_SECRET } from './test-env-defaults';
import { getTestMinioEndpoint } from './test-minio';

const PASSTHROUGH_ENV_KEYS = ['PATH', 'HOME', 'USER', 'TMPDIR', 'LANG', 'LC_ALL'] as const;

/**
 * Builds a minimal, safe environment for spawning the app server in tests.
 * Only pass through variables required by the local test processes.
 */
export function createTestServerEnv(
  overrides: Record<string, string> = {},
): Record<string, string> {
  const env: Record<string, string> = {
    NODE_ENV: 'test',
    DATABASE_URL: getTestDatabaseUrl(),
    ...DEFAULT_TEST_S3_ENV,
    S3_ENDPOINT: getTestMinioEndpoint(),
    TEST_MANAGED_DATABASE_URL: getTestDatabaseUrl(),
    OBJECT_STORE_PRESIGNED_URL_SECRET: TEST_SIGNING_SECRET,
    ...overrides,
  };

  for (const key of PASSTHROUGH_ENV_KEYS) {
    const value = process.env[key];
    if (value) {
      env[key] = value;
    }
  }

  return env;
}
