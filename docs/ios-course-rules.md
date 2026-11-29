# iOS course rules (PWr, Mobile Applications for iOS, 2026/2027)

Condensed from the lecturer's slides (Oleksandr Yeroshkin), lectures W4 (Xcode & app structure) and W5 (Swift basics & core libraries). HexWhisk is a course project, so code here should follow these rules.

## Toolchain
- Xcode 27 (27.1), Swift 6.4 in Swift 6 language mode, iOS SDK 27. Strict data-race safety; new projects are **main actor by default**.
- Use `#Preview` (not `PreviewProvider`, deprecated). `#Playground` (`import Playgrounds`) for quick experiments in any Swift file.
- `@State` is a macro in Xcode 27: a class held in `@State` is created once per view.

## App structure
- App (`@main`, `WindowGroup`) → Scene → View → small reusable subviews.
- Project = container; Target = one product (app, widget, tests) with its own signing/capabilities; Scheme = what to build/run/test and where.

## Implementation rules
- **One type per file; file name = type name** (e.g. `PlayerDetailView.swift`).
- Names: types `UpperCamelCase`, variables `lowerCamelCase`, Bools read as questions (`isLoading`, `hasData`). Clear names, no abbreviations (`player.name`, not `p.n`). Follow the Swift API Design Guidelines.
- `private` by default for anything other files don't need.
- `let` over `var`; `var` only when the value changes.
- **No force unwrap `!`, no `try!`** — use `if let`, `guard let`, `??`, `do/catch`, `try?`.
- Keep `body` small — extract subviews when it grows.
- Format with swift-format (Editor → Structure); SwiftLint is fine too.
- Use `Logger` (OSLog, `subsystem` = bundle ID, `category` per feature) instead of `print()`.

## State & data flow
- `@State` – data owned by one view (private). `@Binding` – pass `@State` to a child.
- `@Observable` final class – ViewModel; hold it in the view with `@State` (no `ObservableObject` / `@Published` / `@StateObject`).
- `@Environment` – values shared by many views.
- UI-state classes are `@MainActor`.
- `struct` by default (models, views); `class` only for shared state. Use `enum` with associated values for screen state (`loading`, `loaded(...)`, `failed(String)`).
- Closures capturing `self` in long-lived storage: `[weak self]`.
- Don't compare `Double` with `==`; mutate array elements via `indices`, not a `for var` copy.

## Architecture
- **MVVM**: View → ViewModel → Service → API. The View never touches the Model/network directly.
- ViewModel holds state + presentation logic (sorting, search filtering). Service does only networking/JSON, `async throws`, checks HTTP status (`200..<300`). API addresses in one place.
- For testability, make services protocols and inject fakes.
- Folders: by layer (Models / ViewModels / Views / Services / Utils) for small apps, or **by feature** (Feature/Model, View, ViewModel, Services + Shared/Components, Extensions, Helpers, Theme) for bigger ones.
- Design all 4 states: loading (`ProgressView`), error (`ContentUnavailableView` + Retry), empty (`ContentUnavailableView`), data.

## Concurrency & networking
- `async/await`, not completion handlers / `DispatchQueue`. Start view work with `.task { }`.
- `URLSession.shared.data(from:)`, HTTPS only (ATS).
- `Codable` + `JSONDecoder` (`.convertFromSnakeCase` or `CodingKeys`); missing/null fields → optionals. Real APIs are messy — parse defensively.

## SwiftUI building blocks (HIG)
- **TabView**: `Tab("Title", systemImage: "x.fill") { }`, `.badge()`, `Tab(role: .search)`, `.tabBarMinimizeBehavior(.onScrollDown)`, `.tabViewStyle(.sidebarAdaptable)` on iPad. Tabs are navigation, not actions (actions → toolbar); few tabs, one-word labels, filled SF Symbols; never hide/disable tabs — explain empty content.
- **List**: items `Identifiable` (and `Hashable` for selection/navigation); sections for grouping; editing via `EditButton`.
- **Navigation**: `NavigationStack` (never `NavigationView`), `NavigationLink(value:)` + `.navigationDestination(for:)`.
- **Text**: use text styles (`.title`, `.headline`, `.body`) for Dynamic Type; body 17 pt, min 11 pt; check Dark Mode and other languages; `Text(value, format: .currency(code:))` for locale formatting.
- **Images**: `.resizable()` before sizing; `.fit` vs `.fill` + `.clipShape`; SF Symbols for icons; tappable image → `Button`. `.symbolEffect(...)` animations. `AsyncImage` with phase handling (spinner / error icon); caches by default on iOS 27.
- **Charts** (Swift Charts): one message per chart; Bar = categories (y from 0), Line = over time, Point = relations; don't rely on color alone; interactivity via `.chartXSelection(value:)`.

## Core libraries
- Standard Library, Foundation (`Date.formatted`, `URL.documentsDirectory`, formatting by locale), SwiftUI, Observation, Swift Charts, OSLog, Swift Testing.
- **SwiftData** for on-device persistence: `@Model`, `.modelContainer(for:)` once at the app, `@Query` + `@Environment(\.modelContext)`; small settings → `@AppStorage`.
- **Foundation Models** (on-device AI, iOS 26+): check `SystemLanguageModel.default.availability`; `LanguageModelSession`; `@Generable` / `@Guide` for structured output. Good for summaries/tags, not facts.

## Testing
- Swift Testing: `import Testing`, `@testable import`, `@Test`, `#expect`; `@MainActor` test suites for main-actor ViewModels. Test ViewModel logic without the UI. ⌘U runs all tests.

## Git
- Small, frequent commits with clear messages ("Add…", "Fix…", "Update…"); feature branches (`feature/...`) + PRs. Never commit secrets. `.gitignore`: `xcuserdata/`, `DerivedData/`, `.DS_Store`.
