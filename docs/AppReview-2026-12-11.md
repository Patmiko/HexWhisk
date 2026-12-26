# HexWhisk app review: 11 Dec 2026

Branch `feature/backend-integration` (35c130e). I tested it on the iPhone 16e Simulator (iOS 27) against the local backend, logged in as the seed user Mika. All 84 unit tests pass. No code was changed. The test recipes I created were deleted afterwards, and the seed likes, saves and comments are back to how they started.

## 1. Feature test results

✅ = works, ⚠️ = works with a problem, ❌ = broken

| Area | Feature | Result |
|---|---|---|
| Discover | Featured card, "Fresh from the coven" list, tag chips, See all → Search | ✅ |
| Discover | Pull to refresh | ✅ |
| Discover | List updates after you share a recipe | ⚠️ Needs a manual pull to refresh (see B1) |
| Search | Typing, tag filters, sort (Quickest / Most loved), Clear all, empty state | ✅ |
| Search | Field auto-capitalizes the first letter | ⚠️ (B4) |
| Search | Sort goes back to Most loved when search is reopened | ⚠️ minor |
| Recipe detail | Gallery with photos and video, page counter and dots, inline video playback | ✅ |
| Recipe detail | Servings stepper, Metric/Imperial switch | ✅ |
| Recipe detail | Opens at the Settings "Default servings" value, not the recipe's own servings | ⚠️ (B5) |
| Recipe detail | Like / comment / save bar | ⚠️ Counts and the "Saved" label are hidden (B2) |
| Recipe detail | Video slide has no poster image (`thumbnailUrl` is null) | ⚠️ (B6) |
| Comments | List, like/unlike, reply, post, delete your own (long press), avatar → profile | ✅ |
| Comments | Attach a photo to a comment | ❌ Not built yet. The design and backend support it (up to 4 images) |
| Share recipe | Pick up to 10 photos and videos, pick order kept, Cover badge, long press to change cover | ✅ |
| Share recipe | Upload of 3 photos + 1 video (18 MB), then gallery shows all 4 in order | ✅ |
| Share recipe | Share button disabled with no explanation, Servings/Cook time placeholders look like real values | ⚠️ (B3) |
| Saved | List, search, tag filter, unsave | ✅ |
| Profile | Header, stats, Recipes/Activity tabs, View all activity, Edit → Settings | ✅ |
| Profile | Still lists recipes deleted elsewhere; no refresh | ⚠️ (B1) |
| Creator profile | Opened from a comment avatar; Follow | ✅ |
| Menu | Discover / Saved / Share shortcuts, Settings | ✅ |
| Menu | Invite Friends (share sheet with the profile link) | ✅ Takes about 2 s with no feedback |
| Menu | Help and feedback, About | ❌ They open `https://hexwhisk.app/...`, which doesn't resolve, so Safari shows a blank page (B7) |
| Settings | Shown and saved via `@AppStorage` | ✅ Your current values (Imperial / 6 / Vegan / notifications off) were left as they were |

**Not tested in this pass:**
- Register, Forgot password and Resend verification (these would need logging out and real email);
- Delete account;
- Change password;
- a private profile seen by another user.

## 2. Bugs and UX issues, in priority order

- **B1: Lists don't refresh after changes.** ✅ *Fixed 11 Dec: `SessionStore.recipesVersion`, reload on Discover and Profile, pull to refresh on Profile and Saved.*
  - After sharing a recipe, Discover only updates on pull to refresh.
  - Profile has no refresh at all. It reloads only when `session.generation` changes (`ProfileView.swift:25`), so it kept showing two deleted recipes.
  - Fix: after a successful share, bump a counter in a shared store or the session, and include it in the `.task(id:)` of Discover and Profile. Also add `.refreshable` to Profile and Saved.
- **B2: The detail action bar hides its text.** ✅ *Fixed 11 Dec: the buttons use an explicit icon + text `HStack`, because the bar ignores `.labelStyle(.titleAndIcon)`.*
  - `socialActions` sits in `ToolbarItemGroup(placement: .bottomBar)` (`RecipeDetailView.swift:68`).
  - On iOS 26+ the bottom bar shows `Label`s as icons only, so the like count, the comment count and "Saved" never appear. The design shows all three.
  - Fix: use `.labelStyle(.titleAndIcon)`, or put the bar in a `safeAreaInset(edge: .bottom)` with your own layout.
- **B3: The Share form doesn't say why Share is disabled.** ✅ *Fixed 11 Dec: `ShareRecipeViewModel.shareHint` lists what's missing under the button; placeholders now read "e.g. 2" / "e.g. 20".*
  - `canShare` (`ShareRecipeViewModel.swift:~100`) needs servings and cook time, but the empty fields show placeholders that look like filled-in values.
  - Fix: use clearer placeholders such as "e.g. 2", and show a hint like "Add servings and cook time to share".
- **B4: Search capitalizes the query.** ✅ *Fixed 11 Dec.*
  - `ClubSearchField` disables autocorrect but not capitalization, so the headline reads "A little noodles magic." even when you typed "Noodles".
  - Fix: add `.textInputAutocapitalization(.never)`.
- **B5: The detail screen starts at the Default servings setting** (`RecipeDetailView.swift:26`), not `recipe.servings`. This may be on purpose, but "6 servings" on a 2-serving recipe is surprising. At least show the original serving count. ✅ *Fixed 11 Dec: detail opens at `recipe.servings`; the unused Default servings setting was removed. Detail also shows a total-nutrition line that follows the stepper.*
- **B6: Video slides have no poster image.** The backend sends `thumbnailUrl: null`. Either create a thumbnail on the server, or make one on the device with `AVAssetImageGenerator`.
- **B7: Help and About go to a domain that doesn't exist.** Point them to a page that exists (a GitHub README, or `mailto:` for feedback), or show an in-app About sheet.
- **B8: Recipes without nutrition show zeros.** They display "0 kcal · 0g protein" and a row of 0s. Hide the nutrition line and card when every value is 0, or make nutrition optional in the model. ✅ *Fixed 11 Dec: cards and detail hide nutrition when every value is 0.*
- **B9: Taps during the back animation can open a card.** A tap made while the back transition was still running landed on a list card. This is minor and usually needs fast tapping.

## 3. Dead code and refactoring opportunities

The code follows the course rules well:
- no `!` force unwraps, `try!`, `as!` or `print`;
- no `ObservableObject` or `NavigationView`;
- one type per file (150 files, about 7.8k lines).

A scan for symbols that nothing references found only protocol requirements, so **there is no clearly dead code**. What's left:

| # | Item | Suggestion |
|---|---|---|
| R1 | `RecipeService.deleteRecipe` is implemented in the API, Sample and test services, but no screen calls it | Add "Delete recipe" (e.g. a menu on your own recipe in detail or Profile), or remove it from the protocol |
| R2 | Comment images: `CommentRow` shows them, but the composer can't attach them | Add a `PhotosPicker` to the composer, or drop image display until it's supported |
| R3 | Two sort defaults: `RecipeQuery.sortOrder = .newest` vs `RecipeSearchViewModel.sortOrder = .mostLoved` | Fine as long as it's intentional. Otherwise use one shared default constant |
| R4 | Optimistic like toggles are duplicated in `CommentsViewModel.toggleLike` and `RecipeDetailViewModel.toggleLike` (flip, ±1, revert on error) | Extract a small helper, e.g. an extension on a `Likeable` protocol |
| R5 | Nutrition text is built in 4 places (`FeaturedRecipeCard`, `RecipeCard`, `RecipeDetailView`, `ShareRecipeViewModel`) | Add a `Nutrition` formatting extension and use it everywhere |
| R6 | The biggest files are `ShareRecipeViewModel` (337 lines), `ShareRecipeView` (261), `RecipeDetailView` (224), `CommentsView` (207) and `SettingsView` (200) | Split the share view model by section (media, ingredients, nutrition validation). Pull the gallery, nutrition card and action bar out of `RecipeDetailView` |
| R7 | 18 `Task { }` blocks are started directly from button actions in views | Acceptable, but async view-model methods called from one place would make cancellation and testing easier |
| R8 | `AppLinks.website` uses `preconditionFailure` on a constant URL | Fine (it isn't a force unwrap), but B7 means the URL itself is wrong |

## 4. Comparison with the Figma designs

| Screen | Match | Differences |
|---|---|---|
| Discover | Close | The design has food photos (seed data has none); glass circle buttons with black icons instead of pink; different tab bar selection style |
| Recipe detail | Close | Action bar counts and "Saved" label missing (B2); the design has a tag in the meta row (shown in the app only when the recipe has tags) |
| Search | Close | Tag chips wrap onto 2 lines; the design has one scrolling row |
| Comments | Close | No photo button in the composer (R2) |
| Share | Close | The app has extra fields (difficulty, structured ingredients, nutrition), which add function and are fine |
| Saved | Very close | The design has an "Edit" button top right; tags wrap onto 2 lines; the design shows the selected chip as dark with an × |
| Profile | Very close | Filled Profile tab icon vs outline in the design |
| Menu | Very close | The panel sits in the middle of the screen; in the design it's near the top |
| Login / Register / Reset | Close (checked from code) | **"Continue with Apple" and "or make an entrance with" are missing** from Login, probably because the backend has no Apple sign-in; same headline, fields and terms footer |
| Login popups | Close | Same copy ("Looks like you're not logged in") |
| Settings | Different on purpose | Extra sections (Appearance, explanatory footers); shows the real account email |

## 5. Suggested order of work
1. B1 refresh after share/delete, and B2 action bar labels (most visible).
2. B7 dead links, and B3 share form hint.
3. B4, B8 (one-line fixes).
4. R1 delete recipe UI, and R2 comment photos (finish features the backend already supports).
5. R4–R6 refactors.
