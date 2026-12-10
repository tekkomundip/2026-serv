# hello: LABSE platform sample and template

A minimal web app that shows the whole delivery flow of the LABSE lab: build once, deploy to dev automatically,
promote the same image to stg and prod through a reviewed pull request.

- dev: https://dev.labse.ce.undip.ac.id/hello/
- stg: https://stg.labse.ce.undip.ac.id/hello/
- prod: https://prod.labse.ce.undip.ac.id/hello/

Use this repo as a template for a team project (`Use this template`, name the repo `<year>-<name>`), then ask the
lecturer or TA to register it in [tekkomundip/platform](https://github.com/tekkomundip/platform).

## The contract
Any language works. The app must:
1. build from the `Dockerfile` at the repo root,
2. run as a non-root numeric user (`USER 10001`) and not write outside `/tmp`,
3. listen on `$PORT`,
4. serve everything under `$BASE_PATH` (for example `/hello`), use relative links, and redirect `$BASE_PATH` to `$BASE_PATH/`,
5. answer `GET $BASE_PATH/healthz` with HTTP 200 and JSON containing `"version": "$APP_VERSION"`,
6. read its database from `DATABASE_URL` (PostgreSQL 18, one database per environment, created by the lab).

The platform sets `PORT`, `BASE_PATH`, `APP_ENV` (`dev`/`stg`/`prod`), `APP_VERSION` (git sha) and `DATABASE_URL`.
Base path settings per framework: Next.js `basePath`, Vite `base`, Express `app.use(BASE_PATH, router)`,
Spring `server.servlet.context-path`, Django `FORCE_SCRIPT_NAME`, Laravel `APP_URL`.

## Flow
1. Branch, commit, open a PR. CI runs tests, renders the manifests and builds the image (not pushed).
2. Review and merge to `main`. CI pushes `ghcr.io/tekkomundip/<repo>:<sha>` and writes that sha to `deploy/dev.yaml`
   on branch `env/dev` (never on `main`, which only changes through reviewed PRs). Argo CD deploys it to dev within
   about two minutes.
3. Promote to stg: Actions, `promote`, Run workflow, `to: stg`. A bot opens a PR changing only `deploy/stg.yaml`.
   The `gate` check proves dev serves that exact version and is healthy. A teammate approves. Merge. Argo CD deploys.
4. Promote to prod the same way (`to: prod`); the gate now checks stg.
5. Roll back: Actions, `rollback`, pick the environment (and optionally a sha). A PR puts back the previous version;
   the gate only allows versions that ran in that environment before. Review, merge.

Who changed what is in the PR history; when it went live is in Argo CD (read-only UI on the lab tailnet).

## Files you own
- `src/`, `test/`, `Dockerfile`: your app.
- `deploy/values.yaml`: port, health path, database on/off, env vars, CPU and memory (max 512Mi).
  Schema: [values.schema.json](https://github.com/tekkomundip/platform/blob/main/charts/app/values.schema.json).
- `deploy/{dev,stg,prod}.yaml`: only the image tag. dev is written by CI on branch `env/dev`; stg and prod by
  promotion and rollback PRs.
- `.github/CODEOWNERS`: put your team here.

Never put secrets in this repo: it is public.

## Run locally
```bash
npm ci && npm test
BASE_PATH=/hello npm start      # http://localhost:8080/hello/
```
