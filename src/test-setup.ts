import { scrubUnsafeTestEnv } from './test/assert-safe-database-url';
import { applyDefaultTestEnv } from './test/test-env-defaults';
import { connectToTestDatabase } from './test/test-database';
import { connectToTestMinio } from './test/test-minio';

scrubUnsafeTestEnv();
applyDefaultTestEnv();
await connectToTestDatabase();
await connectToTestMinio();
