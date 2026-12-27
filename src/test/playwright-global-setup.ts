import { scrubUnsafeTestEnv } from './assert-safe-database-url';
import { applyDefaultTestEnv } from './test-env-defaults';

export default async function globalSetup(): Promise<void> {
  scrubUnsafeTestEnv();
  applyDefaultTestEnv();
}
