# Cocktail API (backend)

NestJS 11 + Prisma 6 + PostgreSQL REST API with JWT auth, email verification, roles (USER / MODERATOR / ADMIN), image uploads and Swagger docs.

> This README describes the project as it is today. It will be renamed to HexWhisk and the data models reworked in the next steps.

## Tech stack

- Node.js 20+ (developed on Node 22), npm
- NestJS 11 (Express)
- Prisma 6 ORM, PostgreSQL 14+
- JWT (`@nestjs/jwt`), bcrypt
- Nodemailer via `@nestjs-modules/mailer` with Handlebars templates
- Swagger UI at `/api`
- Jest + Supertest for unit and e2e tests

## Project structure

```
prisma/
  schema.prisma        database models
  migrations/          SQL migrations (applied with prisma migrate)
  seed.ts              sample data + test accounts
src/
  main.ts              bootstrap, global ValidationPipe, Swagger
  app.module.ts        root module, serves /media statically
  auth/                register, login, verify email, forgot/reset password, guards, roles
  user/                user profile and admin user management
  email/               mail service, templates, cleanup cron job
  cocktails/           cocktails CRUD + image upload
  cocktail-categories/
  cocktail-ingredients/
  ingredients/         ingredients CRUD + image upload
  ingredient-types/
  ratings/
  prisma/              PrismaService
test/                  e2e tests, DB seed/clean helpers
media/                 uploaded images (created by you, contents git-ignored)
```

## 1. Prerequisites

- Node.js 20 or newer: `node -v`
- PostgreSQL running locally (native install or Docker)
- Optional: an SMTP account (for example Gmail with an App Password) if you want registration emails to work

The quickest way to get PostgreSQL is Docker:

```bash
docker run --name cocktail-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
```

## 2. Install dependencies

```bash
npm install
```

`npm install` also runs `husky` to set up git hooks (commitlint on commit messages, prettier via lint-staged on staged files).

## 3. Create the database

Create a database for development. Do not use the database called `postgres` for development data: the e2e tests use it and truncate every table.

```bash
# with Docker
docker exec -it cocktail-postgres psql -U postgres -c "CREATE DATABASE cocktail_api;"

# or with a local psql
psql -U postgres -c "CREATE DATABASE cocktail_api;"
```

## 4. Configure environment variables

Copy the example file and fill it in:

```bash
# macOS / Linux
cp .env.example .env
# Windows PowerShell
Copy-Item .env.example .env
```

Variable reference:

| Variable | Required | Description |
| --- | --- | --- |
| DATABASE_URL | yes | PostgreSQL connection string for development |
| JWTSECRET | yes | Secret for signing JWTs. Login fails without it |
| PORT | no | API port, default 3000 |
| EXPIRY_TIME_MS | no | Read in AuthService but currently unused, default 3600000 |
| FRONTEND_URL | for emails | Base URL used in verification and reset-password links |
| MAIL_HOST | for emails | SMTP host, for example smtp.gmail.com |
| MAIL_PORT | for emails | SMTP port, for example 587 |
| MAIL_USER | for emails | SMTP login (also used as the sender address) |
| MAIL_PASS | for emails | SMTP password (for Gmail: an App Password, not your normal password) |

A strong secret can be generated with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

Note: the app does not use `@nestjs/config`. The `.env` file is loaded as a side effect of Prisma Client being imported, so always start the app from the project root (the folder containing `.env`).

## 5. Generate the Prisma client and run migrations

```bash
npx prisma generate
npx prisma migrate deploy
```

Use `npx prisma migrate dev` instead of `deploy` when you change `schema.prisma` and want to create a new migration.

## 6. Create the media folders

Uploaded images are written to `media/cocktails` and `media/ingredients`. The app does not create these folders and uploads fail with `ENOENT` if they are missing.

```bash
# macOS / Linux
mkdir -p media/cocktails media/ingredients
# Windows PowerShell
New-Item -ItemType Directory -Force media/cocktails, media/ingredients
```

## 7. Seed sample data (optional)

```bash
npm run seed
```

This adds categories, ingredient types, ingredients, cocktails, ratings and three pre-verified accounts (all with the password `password`):

| Role | Email |
| --- | --- |
| ADMIN | Grzyb@gmail.com |
| MODERATOR | Modo@gmail.com |
| USER | Marcin@kghm.com |

The seeded image paths (`/images/...`) do not point to real files; they exist only so filtering and sorting can be tested.

The seed script is not idempotent: running it a second time fails on unique constraints. To start over, reset the database and seed again:

```bash
npx prisma migrate reset
npm run seed
```

## 8. Run the API

```bash
npm run start:dev     # watch mode, for development
npm run start         # single run
```

The API runs on `http://localhost:3000` (or `PORT`).

- Swagger docs: `http://localhost:3000/api`
- `GET /` returns basic API info with status 418 (intentional)
- Uploaded images are served from `http://localhost:3000/media/...`

### Production build

```bash
npm run build
node dist/src/main
```

The compiled entry point is `dist/src/main.js` because `prisma/seed.ts` is compiled too. The existing `npm run start:prod` script points at `dist/main` and will not start until that script is fixed.

## Authentication flow

1. `POST /auth/register` creates the user and sends a verification email (requires SMTP settings).
2. The email link points to `FRONTEND_URL/auth/verify-email?token=...`. With `FRONTEND_URL` set to the API URL, that link calls `GET /auth/verify-email` directly and verifies the account.
3. `POST /auth/login` returns `{ access_token }`. Only verified and enabled users can log in.
4. Send the token as `Authorization: Bearer <token>`. In Swagger click Authorize and paste the token.
5. `POST /auth/forgot-password` emails a link to `FRONTEND_URL/reset-password/<token>`. That route must be handled by a client (the iOS app later), which then calls `POST /auth/reset-password` with the token and new password.

Without SMTP configured, use the seeded accounts to log in.

Creating and editing categories and ingredient types requires the MODERATOR or ADMIN role. Some user-management endpoints require ADMIN.

## Tests

Tests use a separate connection hard-coded in `package.json`:

```
postgresql://test:1234@localhost:5432/postgres?schema=public
```

Create that role once (adjust for your setup):

```sql
CREATE ROLE test WITH LOGIN PASSWORD '1234' CREATEDB;
GRANT ALL ON DATABASE postgres TO test;
\c postgres
GRANT ALL ON SCHEMA public TO test;
```

Then:

```bash
npm run test:prepare   # pushes the Prisma schema into the test database
npm run test           # unit tests
npm run test:e2e       # e2e tests (truncate all tables in the test database)
npm run test:cov       # unit tests with coverage
```

The auth e2e tests send real emails, so they fail unless valid SMTP credentials are set.

## Other scripts

| Script | What it does |
| --- | --- |
| npm run lint | ESLint with autofix (uses @solvro/config) |
| npm run format | Prettier on src, test and README |
| npm run typecheck | TypeScript check without emitting |

## Known issues

- `start:prod` points to `dist/main`; the real entry is `dist/src/main`.
- `main.ts` also serves static files from `dist/media`, which does not exist; the working `/media` route comes from `ServeStaticModule` in `app.module.ts`.
- The mail sender is written as `'"Solvro Cocktail" <${process.env.MAIL_USER}>'` in single quotes, so the variable is never inserted.
- `EXPIRY_TIME_MS` is read but never used; JWT lifetime is hard-coded to 1 hour in `auth.module.ts`.
- Environment variables are not validated at startup; a missing `JWTSECRET` only shows up when someone logs in.
- The seed upserts `Marcin@wp.com` but creates `Marcin@kghm.com`.
- Lint errors remain in several files.
