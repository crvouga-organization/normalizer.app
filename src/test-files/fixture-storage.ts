import type { Logger } from '../lib/logger';
import { S3ObjectStore } from '../lib/object-store/object-store-s3';
import { getS3Config, getS3KeyPrefix } from '../shared/s3-config';

/** Fixture sync uses an existing, explicitly named bucket. Never initialize the app bucket. */
export function fixtureStorage(logger: Logger) {
  const bucket = process.env.TEST_FILES_BUCKET?.trim();
  if (!bucket || bucket === process.env.S3_BUCKET) {
    throw new Error('Fixture sync requires a TEST_FILES_BUCKET separate from S3_BUCKET');
  }
  const objectStore = new S3ObjectStore({
    ...getS3Config(),
    logger,
    storeNamespace: getS3KeyPrefix(),
  });
  return { objectStore, bucket };
}
