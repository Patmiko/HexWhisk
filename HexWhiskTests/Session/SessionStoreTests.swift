//
//  SessionStoreTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Testing
@testable import HexWhisk

@MainActor
struct SessionStoreTests {
    @Test func loggingInSavesTheTokenAndLoadsTheProfile() async throws {
        let tokens = InMemoryTokenStore()
        let session = SessionStore(tokens: tokens, auth: SampleAuthService(), profiles: SampleProfileService())
        #expect(!session.isLoggedIn)

        try await session.login(email: "mika@hexwhisk.app", password: "password")

        #expect(session.isLoggedIn)
        #expect(tokens.accessToken == "sample-token")
        #expect(session.profile?.creator.handle == "mikamoon")
    }

    @Test func aSavedTokenMeansLoggedInAtLaunch() async {
        let session = SessionStore(tokens: InMemoryTokenStore(accessToken: "saved"), auth: SampleAuthService(), profiles: SampleProfileService())

        #expect(session.isLoggedIn)
        await session.restore()
        #expect(session.profile != nil)
    }

    @Test func loggingOutForgetsEverything() async throws {
        let tokens = InMemoryTokenStore(accessToken: "saved")
        let session = SessionStore(tokens: tokens, auth: SampleAuthService(), profiles: SampleProfileService())
        await session.restore()

        session.logout()

        #expect(!session.isLoggedIn)
        #expect(session.profile == nil)
        #expect(tokens.accessToken == nil)
        #expect(!session.hasExpired)
    }

    @Test func anUnauthorizedAnswerEndsTheSession() {
        let session = SessionStore(tokens: InMemoryTokenStore(accessToken: "saved"), auth: SampleAuthService(), profiles: SampleProfileService())

        session.handleUnauthorized()

        #expect(!session.isLoggedIn)
        #expect(session.hasExpired)
    }

    @Test func anUnauthorizedAnswerWhileLoggedOutChangesNothing() {
        let session = SessionStore(tokens: InMemoryTokenStore(), auth: SampleAuthService(), profiles: SampleProfileService())

        session.handleUnauthorized()

        #expect(!session.hasExpired)
    }

    @Test func endsTheSessionOnceTheTokenExpires() throws {
        let tokens = InMemoryTokenStore(accessToken: "saved")
        let session = SessionStore(tokens: tokens, auth: SampleAuthService(), profiles: SampleProfileService())

        session.endIfExpired()
        #expect(session.isLoggedIn)

        tokens.clear()
        session.endIfExpired()
        #expect(!session.isLoggedIn)
        #expect(session.hasExpired)
    }
}
