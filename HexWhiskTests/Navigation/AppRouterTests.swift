//
//  AppRouterTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Testing
@testable import HexWhisk

@MainActor
struct AppRouterTests {
    private func session(isLoggedIn: Bool) -> SessionStore {
        SessionStore(
            tokens: InMemoryTokenStore(accessToken: isLoggedIn ? "token" : nil),
            auth: SampleAuthService(),
            profiles: SampleProfileService()
        )
    }

    @Test func runsTheActionRightAwayWhenLoggedIn() {
        let router = AppRouter()
        var runs = 0

        router.requireLogin(session(isLoggedIn: true)) { runs += 1 }

        #expect(runs == 1)
        #expect(router.presentedOverlay == nil)
    }

    @Test func showsThePromptAndRunsTheActionAfterLogin() async throws {
        let router = AppRouter()
        let session = session(isLoggedIn: false)
        router.presentedSheet = .settings
        var runs = 0

        router.requireLogin(session) { runs += 1 }
        #expect(runs == 0)
        #expect(router.presentedOverlay == .loginPrompt)
        #expect(router.presentedSheet == nil)

        router.openAuth(.login)
        #expect(router.presentedAuthRoute == .login)
        try await session.login(email: "mika@hexwhisk.app", password: "password")
        router.finishAuth(session)

        #expect(runs == 1)
        #expect(router.presentedOverlay == nil)
    }

    @Test func dropsTheActionWhenThePromptIsClosed() async throws {
        let router = AppRouter()
        let session = session(isLoggedIn: false)
        var runs = 0

        router.requireLogin(session) { runs += 1 }
        router.dismissLoginPrompt()
        try await session.login(email: "mika@hexwhisk.app", password: "password")
        router.finishAuth(session)

        #expect(runs == 0)
    }

    @Test func dropsTheActionWhenAuthClosesWithoutLogin() {
        let router = AppRouter()
        let session = session(isLoggedIn: false)
        var runs = 0

        router.requireLogin(session) { runs += 1 }
        router.openAuth(.register)
        router.finishAuth(session)
        router.finishAuth(session)

        #expect(runs == 0)
    }

    @Test func loginAndLogoutStartANewSessionGeneration() async throws {
        let session = session(isLoggedIn: false)
        let start = session.generation

        try await session.login(email: "mika@hexwhisk.app", password: "password")
        #expect(session.generation == start + 1)
        session.logout()
        #expect(session.generation == start + 2)
    }
}
