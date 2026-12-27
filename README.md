# HexWhisk

A SwiftUI recipe-sharing app with a playful "witchy kitchen" theme, built for the PWr "Mobile Applications for iOS" course, plus the NestJS backend it talks to.

- How the app and backend are built: [ARCHITECTURE.md](ARCHITECTURE.md)
- Running the backend: [backend/README.md](backend/README.md)
- Course rules the Swift code follows: [docs/ios-course-rules.md](docs/ios-course-rules.md)

## Placeholder website links

The app links to a project website at `https://hexwhisk.app`. **That site doesn't exist yet**, so these links open a blank page in Safari. That's expected, not a bug.

| Where in the app | Link |
| --- | --- |
| Menu → Help and feedback | `https://hexwhisk.app/help` |
| Menu → About | `https://hexwhisk.app/about` |
| Menu → Invite Friends (the shared link) | `https://hexwhisk.app/@<handle>` |

Every link is defined in one place, [`AppLinks.swift`](HexWhisk/Shared/Helpers/AppLinks.swift). When a real site exists, change the `website` address there and every link follows.
