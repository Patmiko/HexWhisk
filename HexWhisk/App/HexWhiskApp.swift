//
//  HexWhiskApp.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 03/11/2026.
//


import SwiftUI

@main
struct HexWhiskApp: App {
    @AppStorage(AppStorageKey.isDarkModeEnabled) private var isDarkModeEnabled = AppStorageDefault.isDarkModeEnabled
    @Environment(\.scenePhase) private var scenePhase

    @State private var session: SessionStore
    private let services: AppServices

    /// The token store, `APIClient`, services and session depend on each other, so they're built together here.
    init() {
        let tokens = KeychainTokenStore()
        let client = APIClient(tokenProvider: tokens)
        let services = AppServices.api(client: client)
        let session = SessionStore(tokens: tokens, auth: services.auth, profiles: services.profiles)
        client.onUnauthorized = { [weak session] in
            session?.handleUnauthorized()
        }
        self.services = services
        _session = State(initialValue: session)
    }

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .services(services)
                .environment(session)
                .preferredColorScheme(isDarkModeEnabled ? .dark : .light)
                .task {
                    await session.restore()
                }
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active {
                session.endIfExpired()
            }
        }
    }
}
