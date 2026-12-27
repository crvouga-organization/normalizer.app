import { $ } from 'bun';
import turbo from '../turbo.json';

if (turbo.remoteCache.enabled !== false) throw new Error('Checks must use the local cache only');

// Exclude large fixture data and this list of forbidden references.
const files =
  await $`git ls-files -z --cached --others --exclude-standard -- . ':!synced/test-files/*.csv' ':!synced/test-files/*.xlsx' ':!scripts/check-independence.ts'`.text();
const legacy = [
  /\bvault\b|\bvault_|openbao|loadVaultSecrets|normalizeEnvAliases/i,
  /chrisvouga\.dev|(?:crvouga(?:-organization)?|secret(?:\/data)?)\/(?:personal|secret-store)\b/i,
  /\b(?:DEPLOY_DISPATCH_TOKEN|CALLER_GITHUB_TOKEN|TURBO_API|TURBO_TOKEN|TURBO_TEAM)\b/i,
  /\b(?:B2_S3_|B2_BUCKET|NORMALIZER_APP_GOOGLE_)/i,
];

type Scope = { permissions?: 'write-all' | 'read-all' | { packages?: string } };

function unsafeWorkflow(content: string): boolean {
  if (/\b(?:repository[_-]dispatch|id-token|db:migrate|run-migrations\.ts)\b/i.test(content))
    return true;
  if (/uses:\s*['"]?[\w.-]+\/[\w.-]+\/\.github\/workflows\//i.test(content)) return true;

  const workflow = Bun.YAML.parse(content) as Scope & { jobs: Record<string, Scope> };
  for (const [name, { permissions }] of Object.entries({ workflow, ...workflow.jobs })) {
    if (permissions === 'write-all') return true;
    if (typeof permissions === 'object' && permissions.packages === 'write' && name !== 'publish') {
      return true;
    }
  }
  return false;
}

for (const path of files.split('\0').filter(Boolean)) {
  const file = Bun.file(path);
  if (!(await file.exists())) continue;
  const content = await file.text();
  if (
    legacy.some((pattern) => pattern.test(path) || pattern.test(content)) ||
    (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(path) && unsafeWorkflow(content))
  ) {
    // Do not echo lines that might contain credentials.
    console.error(`${path}: unexpected shared configuration, workflow permissions or deployment`);
    process.exitCode = 1;
  }
}
