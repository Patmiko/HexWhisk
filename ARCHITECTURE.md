# HexWhisk Architecture

HexWhisk is a recipe-sharing app with a playful "witchy kitchen" theme. People browse and search recipes, save them, comment, follow other cooks and share their own recipes with photos.

The repository holds two separate projects:

| Folder | What it is | Stack |
| --- | --- | --- |
| [`HexWhisk/`](HexWhisk/) + `HexWhisk.xcodeproj` | The iOS app | Swift 6, SwiftUI, Observation |
| [`backend/`](backend/) | The REST API the app talks to | Node.js, NestJS 11, Prisma 6, PostgreSQL |

Other folders: [`Design/`](Design/) has the app icon sources (SVG + 1024 px PNG). [`docs/`](docs/) has the course rules the Swift code follows.

```mermaid
flowchart LR
    subgraph iOS["iOS app (SwiftUI)"]
        V[Views] --> VM["ViewModels<br/>@Observable"]
        VM --> S{{"Service protocols<br/>Auth, Recipe, Comment, Profile, Config"}}
        S -- app --> A[API* services]
        S -. previews, tests .-> F[Sample* services<br/>built-in sample data]
        A --> CL[APIClient<br/>URLSession + Keychain token]
    end
    CL -- "HTTP + JSON / multipart<br/>Bearer JWT" --> C
    subgraph API["Backend (NestJS)"]
        C[Controllers] --> SV[Services]
        SV --> P[Prisma Client]
        SV --> M[Media storage<br/>./media on disk]
        SV --> E[Email<br/>SMTP]
    end
    P --> DB[(PostgreSQL)]
```

> **Current status:** the app runs against the backend. `HexWhiskApp` builds an `APIClient` and the `API*` services and puts them in the environment; previews and tests use the `Sample*` services. See [How the app talks to the backend](#how-the-app-talks-to-the-backend).

---

## 1. iOS app

### Technologies

| Technology | Used for | Why |
| --- | --- | --- |
| **SwiftUI** | All UI | Declarative UI. This is the course's framework. |
| **Observation** (`@Observable`) | ViewModels, router, shared stores | Replaces `ObservableObject`/`@Published`. Views redraw only when the properties they read change. |
| **Swift Concurrency** (`async/await`, `.task`) | Loading data, uploads, search debounce | Structured. `.task` cancels the work automatically when a view disappears, and `.task(id:)` restarts it when its input changes. |
| **URLSession** | All network calls (`APIClient`) | Built in. Uploads stream from a temporary file, so large videos never sit in memory. |
| **OSLog** (`Logger`) | Error logging | Structured logs in Console.app with a category per feature, used instead of `print()`. |
| **Foundation `Measurement`** | Ingredient unit conversion (metric/imperial) | Correct unit math and locale-aware formatting for free. |
| **PhotosUI** (`PhotosPicker`) | Choosing up to 10 recipe photos and videos | System picker that doesn't need photo-library permission. |
| **AVFoundation / AVKit** | Video thumbnails (`AVAssetImageGenerator`), video playback (`VideoPlayer`) | System frameworks; the backend supports range requests, so seeking works. |
| **Security** (Keychain) | Storing the access token | Survives app restarts and isn't readable like `UserDefaults`. |
| **`@AppStorage`** (UserDefaults) | Settings: dark mode, units, default servings, diet, notifications | Small key-value settings don't need a database. Profile visibility lives on the server instead. |
| **Asset catalog** | Brand colors (`Club*`), sample photos, avatars, icon | Colors have light and dark variants. Assets are referenced by name. |

**Build settings:** Swift 6 language mode with strict concurrency, **MainActor by default** (`SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor`), approachable concurrency, and an iOS 26.2 deployment target. Because of MainActor-by-default, ViewModels and stores don't need an explicit `@MainActor`: UI state lives on the main actor automatically.

### Architecture: MVVM + a service layer

```
View  ──reads/calls──▶  ViewModel  ──async calls──▶  Service protocols  ──▶  APIClient  ──▶  backend
 │                         │                              ├─ API* services (app)
 │                         │                              └─ Sample* services (previews, tests)
 └─ only UI and layout     └─ state + presentation logic
```

- **Views** (`struct ...View`) only lay out UI and forward user actions. They never touch data sources directly.
- **ViewModels** (`@Observable final class ...ViewModel`, held with `@State`) own the screen state and the logic around it: sorting, search filtering, form validation, picking the featured recipe. They are plain classes and can be unit-tested without UI.
- **Services** fetch and send data, one per backend module: `AuthService`, `RecipeService`, `CommentService`, `ProfileService`, `ConfigService`. Each is a **protocol** (`Sendable`, all methods `async throws`) with an `API*` implementation and a `Sample*` one, so the data source can be swapped without touching any screen.
- **Models** are plain `struct`s (`Codable`, `Hashable`, `Identifiable` where needed) and `enum`s.

**How the services reach a screen:** through the SwiftUI environment rather than a singleton:

```swift
extension EnvironmentValues {
    @Entry var recipeService: any RecipeService = SampleRecipeService()
    // … one entry per service
}
// at the root (HexWhiskApp):
RootTabView().services(.api(client: client))
// in a view:
@Environment(\.recipeService) private var recipeService
```

*Why:* previews get the sample services by default, tests inject fakes, and the real backend is wired up once at the app root.

### Screen state: one enum, four looks

```swift
enum LoadState<Value> { case loading, loaded(Value), failed(String) }
```

`LoadStateView` turns this into UI: a `ProgressView` while loading, a `ContentUnavailableView` with **Try again** on error, and the content once loaded. Screens show their own empty state inside the loaded content.
*Why:* with an enum, invalid combinations (such as "loading *and* has an error") can't exist, and every screen gets consistent loading and error UI for free.

### Navigation

All navigation state lives in one `@Observable` **`AppRouter`**, created in `RootTabView` and passed down with `.environment(router)`:

| Router property | Type | Presented as |
| --- | --- | --- |
| `selectedTab` | `AppTab` (`discover`, `saved`, `profile`) | `TabView` with the iOS 18+ `Tab(...)` API |
| `presentedSheet` | `AppSheet` (`settings`, `shareRecipe`) | `.sheet(item:)` |
| `presentedAuthRoute` | `AuthRoute` (`login`, `register`, `resetPassword`, `checkInbox`) | `.fullScreenCover(item:)` |
| `presentedOverlay` | `AppOverlay` (`menu`, `loginPrompt`) | Custom animated overlay on top of the tabs |

Inside each tab, `BaseScreenView` wraps a `NavigationStack` and registers `.navigationDestination(for: Recipe.self)` and `for: Creator.self`, so any `NavigationLink(value: recipe)` opens `RecipeDetailView` and any `NavigationLink(value: creator)` opens `CreatorProfileView`. Search uses a value route (`RecipeSearchRoute`) with `.navigationDestination(item:)`.

**The login gate:** actions that need an account go through `router.requireLogin(session) { … }`. Signed in, the action runs at once. Signed out, the router remembers it, shows the login prompt, and runs it after a successful login (`finishAuth`).
*Why:* destinations are enums and values instead of booleans spread across views. Any screen can open settings or the login prompt without passing closures around.

### Shared state

| Object | Scope | Holds |
| --- | --- | --- |
| `AppRouter` | Whole app (environment) | What is selected or presented |
| `SessionStore` | Whole app (environment) | Whether you're signed in, your profile, and a `generation` that changes on every login/logout so screens reload |
| `SavedRecipesStore` | Whole app (environment) | IDs of saved recipes, filled from the server after login, so the bookmark state matches on every screen |
| `@AppStorage` keys | Whole app (UserDefaults) | User settings. Keys and defaults are defined once in `AppStorageKey` / `AppStorageDefault` so every screen agrees |

`UserDefaults+AppSettings` gives typed access to a setting where `@AppStorage` can't be used (for example in an `init`).

### Folder structure (by feature)

```
HexWhisk/
  App/              HexWhiskApp: @main, WindowGroup, applies dark mode setting
  Navigation/       AppRouter (incl. the login gate), RootTabView, AppTab/AppSheet/AppOverlay/AuthRoute
  Features/
    Discover/       Home feed: featured recipe, quick tag filters, fresh recipes
    Search/         Server-side search: query + tag filters + sort (RecipeSortOrder)
    RecipeDetail/   Recipe page: photo/video gallery, likes, servings scaling, unit conversion
    Comments/       Threaded comments (one reply level): posting, likes, deleting your own
    Saved/          Saved recipes ("spellbook")
    Profile/        Own profile, other cooks' profiles with Follow, private profiles
    ShareRecipe/    Form to publish a recipe: up to 10 photos/videos, ingredient rows, difficulty
    Settings/       Account, appearance, units, privacy, password reset, delete account
    Auth/           Login, register, reset password, check inbox, login prompt
    Menu/           Side navigation menu overlay
  Shared/
    Models/         Recipe, Ingredient, IngredientUnit, Creator, RecipeComment, LoadState, ...
    Networking/     APIClient, APIRequest, APIError, multipart bodies, JSON decoding
    Services/       One protocol + API* + Sample* per backend module, environment wiring, SampleData
    Session/        SessionStore, Keychain and in-memory token stores
    Stores/         SavedRecipesStore
    Components/     Reusable views: RecipeCard, RecipePhoto, RemoteImage, TagChip, LoginRequiredView, Club* inputs, ...
    Helpers/        Logger.app(_:), UserDefaults typed settings, AppLinks, VideoThumbnail
```

Each feature has its own `Views/`, `ViewModels/` and, when needed, `Models/` folder. Code used by more than one feature goes in `Shared/`. Files follow **one type per file, named after the type**.
*Why feature folders:* the app has around ten screens, so grouping by feature keeps everything about one screen in one place.

### Notable decisions in the models

- **`IngredientUnit` never fails to decode.** Known codes (`g`, `ml`, `tbsp`, `tsp`, `piece`) become cases. Anything else becomes `.other(code)`, so one unexpected unit from the server can't break a whole recipe list.
- **Amounts are stored as authored and converted only for display.** `Ingredient.scaled(by:)` multiplies the amount. `displayText(in:)` converts grams and milliliters to the user's `MeasurementSystem` with `Measurement`, showing up to three significant digits. `amount == nil` means "to taste".
- **Form input is validated in the ViewModel.** `ShareRecipeViewModel` limits servings, cook time and nutrition to realistic ranges, which also prevents `Int` overflow when computing recipe totals. Each `IngredientDraft` row checks itself with the backend's rules and reads amounts in the user's locale ("1,5" in Poland).
- **Media URLs are resolved while decoding.** The API sends relative paths (`/media/...`); the decoder turns them into full URLs against the configured base URL, so views just get a `URL`.
- **Optimistic updates with rollback.** Likes, saves, comment likes, Follow and the public-profile switch change the UI at once, then take the server's answer (and its counts), or undo the change if the call fails.
- **Cancellation is not shown as an error.** ViewModels `catch is CancellationError` and stay silent, so leaving a screen mid-load doesn't flash an error.

### Design system

The "Club" theme: named colors in the asset catalog (`ClubBackground`, `ClubInk`, `ClubLavender`, …, each with a dark variant) and reusable controls (`ClubPrimaryButton`, `ClubTextField`, `ClubSearchField`, `TagChip`). `BaseScreenView` gives every tab the same navigation bar, menu button and a custom scroll fade in place of the system blur. Text uses Dynamic Type styles (`.title2`, `.subheadline`, …).

---

## 2. Backend

### Technologies

| Technology | Used for | Why |
| --- | --- | --- |
| **Node.js + TypeScript** | Runtime and language | Typed JavaScript. Large ecosystem. |
| **NestJS 11** (Express) | Web framework | Modules, dependency injection, guards and pipes give a clear structure, similar in spirit to MVVM layers. The project started from the Solvro Cocktail API template. |
| **Prisma 6** | ORM, migrations, seeding | Schema in one file (`schema.prisma`), type-safe queries, versioned SQL migrations. |
| **PostgreSQL** | Database | Relational data (users, recipes, likes, follows), plus native enum arrays for tags. |
| **class-validator / class-transformer** | Request validation (DTOs) | Invalid input is rejected with 400 before it reaches a service. |
| **@nestjs/jwt** | Access tokens and email-link tokens | Stateless auth that works well with a mobile client. |
| **bcrypt** | Password hashing | Slow, salted hashing made for passwords. |
| **Multer** | Multipart uploads (photos, videos) | Standard Express upload handling. |
| **@nestjs/serve-static** | Serving `/media/...` files | Simple file hosting with range requests, so `AVPlayer` can stream and seek videos. |
| **@nestjs-modules/mailer + Nodemailer + Handlebars** | Verification and reset emails | SMTP with HTML templates (`src/email/templates/*.hbs`). |
| **@nestjs/schedule** | Weekly cleanup job | Removes old email-cooldown records. |
| **@nestjs/swagger** | API docs at `/api` | Interactive docs and a "try it out" UI. |
| **Jest + Supertest** | Unit and e2e tests | Unit tests per service and guard. E2e tests hit the real HTTP app against a test database. |
| **ESLint, Prettier, commitlint, Husky** | Code style, commit messages | Shared config from `@solvro/config`. |

### Architecture: modules → controller → service → Prisma

Each feature is a **NestJS module** with the same layers:

```
HTTP request
  → Guards       (AuthGuard / OptionalAuthGuard / RoleGuard / RateLimitGuard)
  → ValidationPipe + DTO   (shape and rules of the body/query)
  → Controller   (routes, Swagger docs, file-upload interceptors)
  → Service      (business rules, permissions, transactions)
  → Prisma       (database)        + MediaService (files) + EmailService (SMTP)
  → Mapper       (database rows → JSON shaped like the Swift models)
```

| Module | Responsibility |
| --- | --- |
| `auth/` | Register, login, email verification, forgot/reset password, guards, token service, role checks |
| `user/` | Account management. Admins and moderators can disable users |
| `recipes/` | Recipe CRUD, search/filter/sort, likes, saves, photo and video gallery (up to 10) |
| `comments/` | Comments and one level of replies with @mention, up to 4 images, comment likes |
| `profiles/` | Own and public profiles, avatar, follow/unfollow, activity feed |
| `media/` | Stores uploads under `./media`, deletes files when their owner is deleted, cleans up temp uploads on failed requests |
| `email/` | Mail sending and the weekly cleanup job |
| `prisma/` | `PrismaService`, the shared database client |
| `common/` | Shared pieces: rate limiter, Prisma error filter, creator shape, handle generation, transforms, validators |

`setup-app.ts` configures the global `ValidationPipe` (whitelisting, rejects unknown fields), the Prisma exception filter and Swagger. Both `main.ts` and the e2e tests use it, so tests run the same configuration as the real server.

### Data model

Defined in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma), with migrations in `prisma/migrations/`.

```mermaid
erDiagram
    User ||--o{ Recipe : writes
    User ||--o{ Comment : writes
    User ||--o{ Follow : "follows / followed by"
    User ||--o{ RecipeLike : ""
    User ||--o{ SavedRecipe : ""
    User ||--o{ CommentLike : ""
    User ||--o{ EmailAction : "email cooldowns"
    Recipe ||--o{ RecipeIngredient : "ordered"
    Recipe ||--o{ RecipeMedia : "ordered, max 10"
    Recipe ||--o{ RecipeLike : ""
    Recipe ||--o{ SavedRecipe : ""
    Recipe ||--o{ Comment : ""
    Comment ||--o{ Comment : "replies (1 level)"
    Comment ||--o{ CommentImage : "max 4"
    Comment ||--o{ CommentLike : ""
```

Key choices:
- **UUID primary keys.** IDs can't be guessed and are safe to expose to the app.
- **Tags as a Postgres enum array** (`RecipeTag[]`) and **steps as `String[]`.** They're always read with the recipe, so separate tables aren't needed.
- **Ingredients in their own ordered table** with a nullable `amount` ("to taste") and a free-text `unit`, matching the app's `Ingredient`.
- **Nutrition stored per serving** as four integer columns.
- **Likes, saves and follows are join tables** with composite keys, so liking twice is impossible at the database level.
- **`onDelete: Cascade`** everywhere it makes sense: deleting a recipe removes its comments, likes and media rows. `MediaService` removes the files.
- **Indexes** on `authorId`, `createdAt` and `cookTimeMinutes` to support the feed and the `newest` and `quickest` sorts.

### Security design

- **Passwords:** bcrypt hashes, 8–72 characters (bcrypt's input limit is 72 bytes). Emails are matched case-insensitively.
- **Separate token types:** every JWT has its own **audience**: access (1 h), email verification (24 h), password reset (15 min). A link from an email can never be used as a login token.
- **Instant revocation:** every request re-reads the account (`AuthTokenService.authenticate`). Each user has a `tokenVersion` that is stored inside their tokens, and it is raised on password change or when the account is disabled. Old tokens stop working at once, and a reset link works only once.
- **Roles:** `USER`, `MODERATOR`, `ADMIN`. Owners can edit or delete their own content. Staff can edit or delete anyone's (`assertCanModify`). Admin rules prevent disabling yourself or an admin.
- **No account enumeration:** forgot-password and resend-verification give the same answer whether the email exists or not.
- **Rate limiting:** a custom in-memory, per-IP, per-endpoint fixed-window guard (for example, login 20 per 15 min). It answers `429` with `Retry-After`. *Why custom:* small and dependency-free. The limitation is that counts aren't shared between server instances.
- **Validation:** DTOs whitelist fields and reject unknown ones. Fields can be omitted but not set to `null`.
- **Error mapping:** `PrismaExceptionFilter` turns database errors into clean HTTP codes (`P2002` → 409 Conflict, `P2025` → 404) instead of 500s.
- **Uploads:** type checks (PNG, JPEG, HEIC, WebP, GIF images; MP4 or MOV videos) and size limits (10 MB images, 200 MB videos). Files get random UUID names. Images are held in memory, while videos are streamed to a temp folder so large files never sit in RAM.

### API shape

REST + JSON. Signed-in calls send `Authorization: Bearer <access_token>`. Some endpoints use **optional auth**: they work for guests, and with a token they also return `isLiked` / `isSaved`. Uploads are `multipart/form-data`, so structured fields (`ingredients`, `steps`, `tags`) are sent as JSON strings inside form fields. File URLs are relative paths (`/media/recipes/<uuid>.jpg`) that the app prefixes with the API base URL. The full endpoint list is in [`backend/README.md`](backend/README.md) and in Swagger at `http://localhost:3000/api`.

### Testing

- **Unit tests** (`src/**/*.spec.ts`): services, guards, mappers and DTOs with Prisma mocked. No database needed (`npm run test`).
- **E2e tests** (`test/*.e2e-spec.ts`): the real Nest app plus Supertest against a **separate** Postgres database (the `test` user), which is emptied between runs. Email is mocked, so tests never send mail. Rate limiting is turned off except in `rate-limit.e2e-spec.ts`.
- `prisma/sample-data.ts` is shared by `npm run seed` and the e2e tests, and mirrors the app's `SampleData.swift`.

---

## How the app talks to the backend

- **One address:** `APIBaseURL` in `HexWhisk/Info.plist` (`http://localhost:3000` for development). `NSAllowsLocalNetworking` allows plain HTTP to localhost only; everything else still needs HTTPS.
- **`APIClient`** sends an `APIRequest`, adds the Bearer token when there is one, checks the status code and maps failures to `APIError` (wrong password, offline, too large, rate limited, …), each with a message the user can read. A `401` on a signed-in call ends the session and shows the login prompt.
- **Sessions:** the access token is stored in the **Keychain** and read back on launch. It lasts an hour and can't be refreshed, so the app logs out when it expires (checked when the app comes back to the foreground).
- **Uploads:** multipart bodies are written to a temporary file and uploaded from there. A new recipe is created with its photos; each video is then added with its JPEG thumbnail; finally the gallery is put in the cook's order.
- **Upload limits** come from `GET /config/upload-limits`, with built-in fallbacks, and are checked before anything is sent.
- **Tests:** the `HexWhiskTests` target (Swift Testing) decodes saved real responses from `HexWhiskTests/Fixtures/` and runs services against a stubbed `URLSession` (`StubServer`). Keychain tests need a signed build (⌘U in Xcode, or ad-hoc signing on the command line).

## Known limitations

- **iOS:** signing in is by email and password only (Sign in with Apple was removed). The access token lasts an hour and can't be refreshed, so the user logs in again after it expires. Not built yet: an Edit profile screen (Edit still opens Settings), editing or deleting a recipe after it's shared, photos in comments, and notifications. The website links in `AppLinks` are placeholders.
- **Backend:** uploaded files live on the server's disk (`./media`). Production should move them to object storage (S3, R2, Supabase Storage). The rate limiter is in-memory per process. Environment variables aren't validated at startup. Videos aren't transcoded, so the app must send a thumbnail. More in [`backend/README.md`](backend/README.md#known-issues).
