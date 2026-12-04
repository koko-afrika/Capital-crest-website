# CapitalCrest Realty — Cloudflare migration

This branch replaces AppDeploy runtime dependencies with a Cloudflare Worker API.

## Required Cloudflare resources
- D1 database named `capitalcrest-db`
- R2 bucket named `capitalcrest-files`
- Worker secret `ADMIN_TOKEN` (a long, random value)

Update `database_id` in `wrangler.toml` with the D1 database ID. Create the D1 database and R2 bucket before deploying.

## Build
`npm ci && npm run build`

## Deploy
Use the Cloudflare Git integration with this branch after configuring the D1 and R2 bindings and setting `ADMIN_TOKEN`.
