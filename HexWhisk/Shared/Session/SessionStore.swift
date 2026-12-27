//
//  SessionStore.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Observation
import OSLog

/// Who is signed in. Created once in `HexWhiskApp` and shared through the environment.
///
/// The token lasts an hour and can't be refreshed, so the session ends when the server answers
/// `401` (`handleUnauthorized()`) or when the token's own expiry passes (`endIfExpired()`).
@Observable
final class SessionStore {
    private(set) var isLoggedIn: Bool
    /// Your own profile, once loaded. `nil` while signed out or before it has loaded.
    private(set) var profile: CreatorProfile?
    /// `true` after the session ended on its own, so the app can ask the user to log in again.
    var hasExpired = false
    /// Goes up on every login and logout. Screens that show the user's own data reload when it changes,
    /// so they never keep showing the previous account.
    private(set) var generation = 0
    /// Goes up when the user shares a recipe, so lists that show recipes load again.
    /// Unlike `generation`, it means "same account, new data", so screens keep their content while reloading.
    private(set) var recipesVersion = 0

    private let tokens: any TokenStore
    private let auth: any AuthService
    private let profiles: any ProfileService
    private let logger = Logger.app("Session")

    init(tokens: any TokenStore, auth: any AuthService, profiles: any ProfileService) {
        self.tokens = tokens
        self.auth = auth
        self.profiles = profiles
        isLoggedIn = tokens.accessToken != nil
    }

    /// Loads the profile of a session saved by an earlier launch. A rejected token logs out;
    /// being offline keeps the session, so the app still opens signed in without a connection.
    func restore() async {
        guard isLoggedIn else { return }
        await reloadProfile()
    }

    /// Throws `APIError` for the login screen to explain (wrong password, unverified email…).
    func login(email: String, password: String) async throws {
        let token = try await auth.login(email: email, password: password)
        try tokens.save(token)
        isLoggedIn = true
        hasExpired = false
        generation += 1
        logger.info("Logged in")
        await reloadProfile()
    }

    func logout() {
        tokens.clear()
        isLoggedIn = false
        profile = nil
        generation += 1
        logger.info("Logged out")
    }

    /// Called by `APIClient` when a signed-in request gets `401`.
    func handleUnauthorized() {
        guard isLoggedIn else { return }
        logout()
        hasExpired = true
    }

    /// Logs out once the token has expired. Call it when the app comes back to the foreground.
    func endIfExpired() {
        if isLoggedIn && tokens.accessToken == nil {
            handleUnauthorized()
        }
    }

    /// Keeps the shared profile current after the user edits it.
    func update(_ profile: CreatorProfile) {
        self.profile = profile
    }

    /// Call after the user's recipes change on the server, e.g. after sharing one.
    func noteRecipesChanged() {
        recipesVersion += 1
    }

    private func reloadProfile() async {
        do {
            profile = try await profiles.fetchMine()
        } catch APIError.unauthorized {
            handleUnauthorized()
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading your profile failed: \(error.localizedDescription)")
        }
    }
}
