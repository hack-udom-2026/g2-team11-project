# Project rules

This is a small web app built by high school students in a hackathon camp. They direct you, do not write code, and read only a few key lines when something breaks, so keep everything simple and follow these rules exactly.

## Stack (do not change)

- Front-end: plain HTML, CSS and JavaScript in `webpage/`. No framework, no build step, no CDN libraries.
- Keep the page in three files: `webpage/index.html` (HTML), `webpage/style.css` (CSS), `webpage/script.js` (JavaScript). Do not put CSS or JavaScript inside the HTML.
- Back-end: Express 5 in `api/index.js`, running inside a Cloudflare Worker.
- Database: Cloudflare D1 (SQLite), binding name `DB`. SQL files, if any, go in `database/`.
- Tools: `wrangler` runs the app locally. Do not add any other npm package.
- User-facing text is in Thai. New UI text must have both Thai and English.

## How the Worker runs Express

Use exactly this shape. Do not use `app.listen` alone, `export default app`, Hono, or `fetch` handlers.

```js
import express from "express";
import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { env } from "cloudflare:workers";

const app = express();
app.use(express.json());

// routes here, all under /api/

createServer(app).listen(8080);
export default httpServerHandler({ port: 8080 });
```

`wrangler.jsonc`:

```jsonc
{
  "name": "my-app",
  "main": "api/index.js",
  "compatibility_date": "2026-11-01",
  "assets": { "directory": "./webpage/" },
  "d1_databases": [
    { "binding": "DB" }
  ]
}
```

`package.json` has `"type": "module"`, dependency `express` ^5, devDependency `wrangler` ^4, and script `"dev": "wrangler dev"`.

## Database

- Read and write with `env.DB.prepare(sql).bind(...).all()`, `.first()` or `.run()`.
- Never add `database_id`, `database_name`, or `remote: true` to `wrangler.jsonc`. `wrangler dev` makes the local database, and the teacher's deploy makes the online one.
- Create tables in the Worker itself with `CREATE TABLE IF NOT EXISTS`, once, before the first query. Do not create a `migrations/` folder: SQL files go in `database/`.
- When the API starts using D1, it must run `CREATE TABLE IF NOT EXISTS` itself before the first query, even if `database/*.sql` already creates the table.
- Use `RETURNING *` to send back the row you just inserted or updated.
- Migrations, backfill and seed run at Worker startup. Never delete or overwrite existing user data on deploy; seed must never reset the password of an existing account. Back up local D1 before schema changes.
- Existing accounts must keep logging in. If the password hash changes, verify the old hash and rehash on the next successful login.
- Never touch production D1 or use `--remote` without explicit permission.

## Work rules (fix-redesign)

- Work only in branch `fix-redesign`. Never push, merge, deploy, or run `wrangler login`; the teacher deploys.
- Test locally with `wrangler dev` / local D1 only. Use `npm test` (miniflare) and local preview data.
- Follow phases 0–5 in `FIX_PROMPT.md` in order. Do one small change per commit, test, update `PROGRESS.md`.
- `FIX_PROMPT.md` and `PROGRESS.md` are in `.gitignore` because they contain vulnerability notes. Never commit them.
- Never print or commit secrets, passwords, or tokens. Paid services and irreversible actions: stop and ask first.
- Never delete or change test accounts without asking. Seed passwords for existing accounts must not be reset.
- All permission checks (admin, EXP, XEN, approvals) are enforced on the server. Regular users calling admin APIs get 403.
- Users can never approve their own quest submission.
- XEN transfers/purchases must be atomic (D1 batch + CHECK balance >= 0) and idempotent. Winner rule for XEN from quest self-check: ask user before changing.
- Sessions use HttpOnly cookies with SameSite and Origin/CSRF checks. If moving tokens off localStorage, reject cross-origin state-changing requests.
- Passwords are hashed; minimum 8 characters for new/changed passwords. Do not hardcode admin passwords in source.
- Escape all user content in HTML, use prepared statements for SQL.
- Simulated KYC must use fake reference codes, never ask for a real national ID number.
- Grant XEN, role change, product removal and XEN transfer require a confirm step.
- UI text must match what the code actually does. Simulated/demo features must say demo. Do not add invented features.
- After a change, reply in Thai in 2–3 short lines: what changed and how to check it, and show only the key API/DB line with one short Thai sentence. End with the Local Explorer link after database changes.
- End each phase with tests, commit, `PROGRESS.md` update, short summary, then wait for the user to type "ต่อ".
- Phase 5 preview only when the user orders it, using a separate preview database and waiting for approval before production.
