export const DEFAULT_TEST_S3_ENV = {
  S3_ACCESS_KEY: 'minioadmin',
  S3_SECRET_KEY: 'minioadmin',
  S3_BUCKET: 'test-bucket',
  S3_REGION: 'us-east-1',
  S3_USE_SSL: 'false',
} as const;

export const TEST_SIGNING_SECRET = 'normalizer-test-only';

/** Never reuse the developer's storage, signing key or OAuth configuration. */
export function applyDefaultTestEnv(): void {
  delete process.env.S3_ENDPOINT;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_CLIENT_SECRET;
  delete process.env.SERVER_BASE_URL;
  Object.assign(process.env, DEFAULT_TEST_S3_ENV, {
    OBJECT_STORE_PRESIGNED_URL_SECRET: TEST_SIGNING_SECRET,
  });
}
