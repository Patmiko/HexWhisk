# HexWhisk backend

NestJS 11 + Prisma 6 + PostgreSQL API for the HexWhisk iOS recipe app: accounts with email verification, recipes with photos, likes, saved recipes, threaded comments, profiles with followers, and an activity feed. JSON responses match the Swift models in the app (`Recipe`, `Ingredient`, `RecipeComment`, `Creator`, `CreatorProfile`, `ProfileActivity`).

## Quick start

From this `backend` folder, with Node.js 20+ and Docker installed:

```bash
# 1. Database
docker run --name hexwhisk-postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
docker exec -it hexwhisk-postgres psql -U postgres -c "CREATE DATABASE hexwhisk;"

# 2. Config (Windows PowerShell: Copy-Item .env.example .env)
cp .env.example .env
#    then set JWTSECRET in .env (see "Environment variables")

# 3. Install (also runs prisma generate)
npm install

# 4. Create the tables and load sample data
npx prisma migrate dev --name init   # first time only; later just: npx prisma migrate dev
npm run seed

# 5. Run
npm run start:dev
```

Open http://localhost:3000/api for Swagger. Log in with a sample account, click Authorize and paste the `access_token`.

## Sample accounts

All passwords are `password`. All accounts are already verified, so no email setup is needed to log in.

| Role | Email | Handle |
| --- | --- | --- |
| ADMIN | admin@hexwhisk.app | hexwhisk_admin |
| MODERATOR | moderator@hexwhisk.app | hexwhisk_mod |
| USER | mika@hexwhisk.app | mikamoon |
| USER | jules@hexwhisk.app | julespark |
| USER | luna@hexwhisk.app | lunachen |

The seed mirrors `SampleData.swift`: 5 recipes, likes, saves, follows and a comment thread. Running `npm run seed` again is safe. To wipe and reload everything: `npx prisma migrate reset` (it re-seeds automatically).

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| DATABASE_URL | yes | PostgreSQL connection string for development |
| JWTSECRET | yes | Secret for signing tokens. Login fails without it |
| PORT | no | API port, default 3000 |
| FRONTEND_URL | for emails | Base URL used in verification and reset-password links. Locally, use the API URL |
| MAIL_HOST | for emails | SMTP host, for example smtp.gmail.com |
| MAIL_PORT | for emails | SMTP port, for example 587 |
| MAIL_USER | for emails | SMTP login, also the sender address |
| MAIL_PASS | for emails | SMTP password (Gmail: an App Password) |
| EXPIRY_TIME_MS | no | Read but currently unused |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

The `.env` file is loaded by Prisma Client when the app starts, so always run commands from this `backend` folder.

## Data model

Defined in `prisma/schema.prisma`:

| Model | What it stores |
| --- | --- |
| User | Account, role, public profile (name, handle, bio, location, avatar) |
| Recipe | Title, cook time, difficulty, servings, tags, steps, nutrition per serving |
| RecipeIngredient | Ordered ingredient lines: amount (nullable), unit code, name |
| RecipeMedia | Ordered photos and videos of a recipe (up to 10), with an optional video thumbnail |
| RecipeLike | Who liked which recipe |
| SavedRecipe | A user's Saved list |
| Comment | Comments and one level of replies, with an optional @mention |
| CommentImage | Ordered images on a comment (up to 4) |
| CommentLike | Who liked which comment |
| Follow | Who follows whom |
| EmailAction | Cooldowns for verification and reset emails |

Ingredients are stored exactly as the app sends them: `amount` (number or `null` for "to taste"), `unit` (any short text, or `null` for countable items like eggs) and `name`. The app converts `g`, `ml`, `tbsp` and `tsp` and shows any other unit as written. Tags and difficulty use the same raw values as the Swift enums.

## API overview

Full details and a try-it-out UI are in Swagger at `/api`. Signed-in requests send `Authorization: Bearer <token>`.

| Method | Path | Auth | Used by |
| --- | --- | --- | --- |
| POST | /auth/register | - | Register |
| POST | /auth/login | - | Login, returns access_token (401 wrong email or password, 403 disabled or not verified) |
| POST | /auth/resend-verification | - | Send a new verification link |
| GET | /auth/verify-email?token= | - | Email link |
| POST | /auth/forgot-password | - | Reset password |
| POST | /auth/reset-password | - | Reset password |
| GET | /recipes?q=&tags=&sort=&authorId=&limit=&offset= | optional | Discover, Search |
| GET | /recipes/saved | required | Saved |
| GET | /recipes/:id | optional | Recipe detail |
| POST | /recipes | required | Share recipe (multipart, media field, up to 10 files) |
| PATCH | /recipes/:id | author or staff | Edit recipe text fields |
| POST | /recipes/:id/media | author or staff | Add a photo or video (file field, optional thumbnail field) |
| PATCH | /recipes/:id/media | author or staff | Reorder photos and videos (mediaIds) |
| DELETE | /recipes/:id/media/:mediaId | author or staff | Remove a photo or video |
| DELETE | /recipes/:id | author or staff | Delete recipe |
| POST, DELETE | /recipes/:id/like | required | Like button |
| POST, DELETE | /recipes/:id/save | required | Save button |
| GET | /recipes/:recipeId/comments | optional | Comments |
| POST | /recipes/:recipeId/comments | required | Comment or reply (parentId), multipart images field, up to 4 |
| DELETE | /comments/:id | author or staff | Delete comment |
| POST, DELETE | /comments/:id/like | required | Comment like |
| GET | /profiles/me | required | Profile |
| PATCH | /profiles/me | required | Edit profile (multipart, avatar field), including `isPublic` |
| DELETE | /profiles/me | required | Delete your account and everything you posted (body: `password`) |
| DELETE | /profiles/me/avatar | required | Remove profile picture |
| GET | /profiles/me/activity | required | Profile activity |
| GET | /profiles/:handle | optional | Another cook's profile (private ones show only `creator` and `isPublic` to others) |
| POST, DELETE | /profiles/:handle/follow | required | Follow button (following a private profile answers 403) |
| GET | /config/upload-limits | - | Upload limits the app checks before sending files |

Notes for the app:

- `sort` is `newest` (default), `mostLoved` or `quickest`, like `RecipeSortOrder`. `tags` is comma-separated and a recipe must have all of them.
- Sending a token on "optional" endpoints adds `isLiked` and `isSaved` to recipes and `isLiked` to comments.
- `POST /recipes` takes `ingredients` as a list of `{ "amount": 2, "unit": "tbsp", "name": "white miso" }` and `steps` as a list of strings. The request is multipart (for the `media` files), so send `ingredients`, `steps` and `tags` as JSON strings in their form fields, e.g. `ingredients=[{"amount":2,"unit":null,"name":"eggs"}]`. `PATCH /recipes/:id` takes the same fields as a plain JSON body.
- File URLs (`url`, `thumbnailUrl`, `photoUrl`, `avatarUrl`) are paths like `/media/recipes/<id>.jpg`; prefix them with the API base URL. Videos support range requests, so `AVPlayer` can stream and seek.
- A recipe has `media`: an ordered list of `{ id, type: "image" | "video", url, thumbnailUrl }`. `photoUrl` is the cover for cards: the first photo, or the first video's thumbnail.
- Uploads: photos are PNG, JPEG, HEIC, WebP or GIF up to 10 MB; videos are MP4 or MOV up to 200 MB. Comments and avatars take photos only. Files are deleted when their recipe, comment or avatar is removed.
- New accounts get a handle from their email (for example `mika.moon`), which they can change with `PATCH /profiles/me`.
- Private profiles (`isPublic: false`) hide bio, location and counts from everyone except the owner and staff. Recipes and comments stay public. Existing followers stay and can unfollow, but nobody new can follow.
- Deleting an account (`DELETE /profiles/me`) needs the current password, removes the user's recipes, comments, likes, saves and follows through database cascades, and deletes their files: avatar, recipe media and images of every removed comment.
- Admin user management (`/user/...`): moderators and admins can disable normal users, only admins can disable moderators, nobody can disable an admin or themselves.

## Security rules

- Access tokens last 1 hour. Every request re-checks the account, so disabling a user or changing their role takes effect immediately. Changing the password (reset link) logs out every device.
- Email links have their own token types: a verification or reset link can never be used as a login token, and a reset link works only once.
- Passwords are 8 to 72 characters. Emails are matched case-insensitively.
- Registering again with an email that was never verified replaces that account's password and sends a new link. `/auth/forgot-password` and `/auth/resend-verification` answer the same whether or not the email exists.
- Rate limits per client IP: login 20 per 15 minutes; account deletion 5 per hour; register 10, resend-verification 5, forgot-password 5 and reset-password 10 per hour; recipe creation 30 and gallery uploads 60 per hour; comments 30 per 10 minutes; profile edits 30 per hour. Over the limit the API answers 429 with `Retry-After`. Set `RATE_LIMIT_DISABLED=true` to turn them off (the e2e tests do, except `rate-limit.e2e-spec.ts`). Behind a reverse proxy, enable Express `trust proxy` so limits see the real client IP.
- Fields can be left out of an update but not set to `null` (400). Database conflicts answer 409 (taken handle or email) or 404 (record just deleted) instead of 500.

## Tests

Tests use a separate database user and connection, set in `package.json`:

```
postgresql://test:1234@localhost:5432/postgres?schema=public
```

The e2e tests empty every table in that database, so keep it separate from `hexwhisk`. Create the role once:

```bash
docker exec -it hexwhisk-postgres psql -U postgres -c "CREATE ROLE test WITH LOGIN PASSWORD '1234' CREATEDB;" -c "GRANT ALL ON DATABASE postgres TO test;" -c "GRANT ALL ON SCHEMA public TO test;"
```

Then:

```bash
npm run test           # unit tests, no database needed
npm run test:prepare   # push the schema into the test database (after every schema change)
npm run test:e2e       # e2e tests against the test database
```

No test sends real email: the auth e2e tests replace the email service with a mock, so no SMTP settings are needed to run the tests.

## Production build

```bash
npm run build
npm run start:prod
```

## Project structure

```
prisma/
  schema.prisma       data model
  migrations/         created by prisma migrate
  sample-data.ts      sample data shared by the seed and the e2e tests
  seed.ts             npm run seed
src/
  main.ts             bootstrap, validation, Swagger
  app.module.ts       modules, serves /media
  auth/               register, login, email verification, password reset, guards
  user/               account and admin user management
  email/              mail service and templates
  recipes/            recipes, likes, saved, photo and video galleries
  comments/           comments, replies, comment likes
  profiles/           profiles, follows, activity feed
  media/              photo and video storage under ./media, temp upload cleanup
  common/             shared helpers (creator shape, transforms)
test/                 e2e tests and database helpers
```

## Known issues

- Environment variables are not validated at startup; a missing `JWTSECRET` only shows up when someone logs in.
- `EXPIRY_TIME_MS` is read but unused; the login token lifetime is fixed at 1 hour in `auth.module.ts`.
- Husky git hooks don't run because the repository root is one folder up.
- Videos are stored as uploaded. There is no server-side conversion or thumbnail generation, so the app should send a thumbnail for each video.
- Uploaded files live in `./media` on the server's disk. For production, move them to object storage (S3, Cloudflare R2, Supabase Storage).
