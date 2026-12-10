//
//  LoginViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class LoginViewModel {
    var email = ""
    var password = ""
    private(set) var isSubmitting = false
    private(set) var isResending = false
    private(set) var status: AuthStatus?
    /// The account exists but its email isn't verified yet, so offer to resend the link.
    private(set) var needsVerification = false

    private let logger = Logger.app("Auth")

    var canLogIn: Bool {
        !AuthInputRules.trimmedEmail(email).isEmpty && !password.isEmpty && !isSubmitting
    }

    /// Returns `true` when the user is now logged in.
    func logIn(using session: SessionStore) async -> Bool {
        guard canLogIn else { return false }
        isSubmitting = true
        status = nil
        needsVerification = false
        defer { isSubmitting = false }

        do {
            try await session.login(email: AuthInputRules.trimmedEmail(email), password: password)
            return true
        } catch APIError.unauthorized {
            status = .error("Wrong email or password.")
        } catch APIError.forbidden(let reason) {
            // 403 means either "verify your email first" or "this account is disabled".
            needsVerification = reason.localizedCaseInsensitiveContains("verif")
            status = .error(reason)
        } catch let error as APIError {
            status = .error(error.message)
        } catch {
            logger.error("Logging in failed: \(error.localizedDescription)")
            status = .error("We couldn’t log you in. Try again in a moment.")
        }
        return false
    }

    func resendVerification(using auth: any AuthService) async {
        isResending = true
        defer { isResending = false }
        do {
            status = .info(try await auth.resendVerification(email: AuthInputRules.trimmedEmail(email)))
            needsVerification = false
        } catch let error as APIError {
            status = .error(error.message)
        } catch {
            logger.error("Resending verification failed: \(error.localizedDescription)")
            status = .error("We couldn’t send the email. Try again in a moment.")
        }
    }
}
