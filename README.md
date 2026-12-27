# normalizer.app

## Local development

Use Bun 1.3.14 and Node.js 22. Install dependencies at the repository root.

```sh
bun install --frozen-lockfile
cp .env.example .env
```

Bun loads the ignored `.env` file. You can also set the variables directly in the environment. Keep credentials separate for development and production.

- Set `DATABASE_URL` to a dedicated development PostgreSQL database. The application and job queue use the existing `normalizer_app` and `normalizer_app_graphile_worker` schemas.
- Supply `S3_ENDPOINT` (including the scheme), `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `S3_BUCKET` and `S3_REGION` for development S3-compatible storage. Use a project-owned bucket. Keep existing object keys and their `normalizer-app/` prefix intact.
- Generate a random `OBJECT_STORE_PRESIGNED_URL_SECRET` with `openssl rand -hex 32` for a new environment. The server and worker in that environment must use the same key. Changing it invalidates outstanding signed links.
- Set `SERVER_BASE_URL` to the browser-facing origin. The local default is `http://localhost:8080`.

After verifying the development database and storage targets, run

```sh
bun run db:migrate
bun run dev
```

The server starts the worker in the same process by default. To run them separately, set `DISABLE_IN_PROCESS_WORKER=true` on the server and start `bun run src/worker.tsx` with the same database and storage configuration.

Anonymous access works without Google credentials. To enable sign-in, supply `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and register the exact callback at `<SERVER_BASE_URL>/api/auth/google/callback`. AI normalization jobs need a project-specific `OPENAI_API_KEY`. See [the environment template](.env.example) for optional overrides.

## Checks

Run these from a clean checkout with Docker available. No application configuration or external service credentials are required.

```sh
bun install --frozen-lockfile
bunx playwright install chromium --only-shell
bun run check
```

The checks enforce repository independence, formatting, types, circular dependencies, unit and integration tests, and Chromium tests. Run `bun run check:independence`, `bun run test` or `bun run e2e` separately when iterating. Use `bun run test` so the harness starts disposable PostgreSQL and MinIO on loopback. Browser tests also reserve port 5001. The cache is local.

Fixtures are checked in under `synced/test-files`. The optional `test-files:pull` and `test-files:push` commands require an explicit `TEST_FILES_BUCKET` on the configured S3 endpoint. Keep this bucket separate from application data.

## CI and images

Pull requests and updates to `main` run the same isolated checks. A manual run on `main` can additionally select `test_openai` to run live integration tests. This requires the repository secret `NORMALIZER_OPENAI_API_KEY` and consumes API credits. Locally, opt in with `bun run test --live-openai` and a dedicated `OPENAI_API_KEY`.

After a successful push check on `main`, the publish job uses the built-in GitHub token to publish both components to the repository’s GHCR package. Each component tag includes the full commit SHA. The job reads each manifest back and compares its digest to the build result.

- `ghcr.io/<owner>/<repository>:server-<sha>`
- `ghcr.io/<owner>/<repository>:worker-<sha>`

Publishing stops at the registry. No workflow deploys the application or migrates a live database. Before a production release, independently configure the runtime inputs, verify the target database and object storage, confirm a restorable backup, and obtain approval for any data transfer or migration. Run `bun run db:migrate` only against the approved target. Preserve schema names, object bucket references and keys when moving existing data.
