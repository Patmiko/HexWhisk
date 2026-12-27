//
//  AuthViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Testing
@testable import HexWhisk

/// An auth service whose login always fails with the given error.
private struct FailingAuthService: AuthService {
    let error: APIError

    func login(email: String, password: String) async throws -> String { throw error }
    func register(email: String, password: String, name: String) async throws -> String { throw error }
    func resendVerification(email: String) async throws -> String { "We sent a new link." }
    func forgotPassword(email: String) async throws -> String { throw error }
}

@MainActor
struct AuthViewModelTests {
    private func session(failingWith error: APIError) -> SessionStore {
        SessionStore(tokens: InMemoryTokenStore(), auth: FailingAuthService(error: error), profiles: SampleProfileService())
    }

    private func filledLogin() -> LoginViewModel {
        let viewModel = LoginViewModel()
        viewModel.email = "  mika@hexwhisk.app "
        viewModel.password = "password"
        return viewModel
    }

    @Test func loginSucceeds() async {
        let session = SessionStore(tokens: InMemoryTokenStore(), auth: SampleAuthService(), profiles: SampleProfileService())

        let isLoggedIn = await filledLogin().logIn(using: session)

        #expect(isLoggedIn)
        #expect(session.isLoggedIn)
    }

    @Test func wrongPasswordSaysSo() async {
        let viewModel = filledLogin()

        let isLoggedIn = await viewModel.logIn(using: session(failingWith: .unauthorized("Invalid email or password")))

        #expect(!isLoggedIn)
        #expect(viewModel.status == .error("Wrong email or password."))
        #expect(!viewModel.needsVerification)
    }

    @Test func unverifiedAccountOffersToResend() async {
        let viewModel = filledLogin()

        _ = await viewModel.logIn(using: session(failingWith: .forbidden("Verify your email before logging in")))
        #expect(viewModel.needsVerification)

        await viewModel.resendVerification(using: FailingAuthService(error: .offline))
        #expect(viewModel.status == .info("We sent a new link."))
        #expect(!viewModel.needsVerification)
    }

    @Test func disabledAccountDoesNotOfferToResend() async {
        let viewModel = filledLogin()

        _ = await viewModel.logIn(using: session(failingWith: .forbidden("This account is disabled")))

        #expect(!viewModel.needsVerification)
        #expect(viewModel.status == .error("This account is disabled"))
    }

    @Test func registerChecksTheFormBeforeSending() {
        let viewModel = RegisterViewModel()
        viewModel.email = "mika@hexwhisk.app"
        viewModel.nickname = "Mika"
        viewModel.password = "short"
        #expect(viewModel.problem == "Use 8–72 characters for your password.")
        #expect(!viewModel.canRegister)

        viewModel.password = "long enough"
        viewModel.repeatedPassword = "long enougg"
        #expect(viewModel.problem == "The passwords don’t match.")

        viewModel.repeatedPassword = "long enough"
        #expect(viewModel.problem == nil)
        #expect(viewModel.canRegister)
    }

    @Test func registerExplainsATakenEmail() async {
        let viewModel = RegisterViewModel()
        viewModel.email = "mika@hexwhisk.app"
        viewModel.nickname = "Mika"
        viewModel.password = "password123"
        viewModel.repeatedPassword = "password123"

        let email = await viewModel.register(using: FailingAuthService(error: .conflict("An account with this email already exists")))

        #expect(email == nil)
        #expect(viewModel.status == .error("An account with this email already exists. Try logging in."))
    }

    @Test func registerReturnsTheTrimmedEmail() async {
        let viewModel = RegisterViewModel()
        viewModel.email = " ada@example.com "
        viewModel.nickname = "Ada"
        viewModel.password = "password123"
        viewModel.repeatedPassword = "password123"

        #expect(await viewModel.register(using: SampleAuthService()) == "ada@example.com")
    }

    @Test(arguments: ["", "mika", "mika@", "@hexwhisk.app", "mika@hexwhisk", "mi ka@hexwhisk.app"])
    func rejectsImplausibleEmails(email: String) {
        #expect(!AuthInputRules.isPlausibleEmail(email))
    }
}
