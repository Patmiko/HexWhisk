//
//  ResetPasswordViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class ResetPasswordViewModel {
    var email = ""
    private(set) var isSubmitting = false
    private(set) var status: AuthStatus?

    private let logger = Logger.app("Auth")

    var canSubmit: Bool {
        AuthInputRules.isPlausibleEmail(AuthInputRules.trimmedEmail(email)) && !isSubmitting
    }

    func requestReset(using auth: any AuthService) async {
        guard canSubmit else { return }
        isSubmitting = true
        status = nil
        defer { isSubmitting = false }

        do {
            _ = try await auth.forgotPassword(email: AuthInputRules.trimmedEmail(email))
            // The server answers the same whether or not the account exists, so the message does too.
            status = .info("If that email has an account, we’ve sent a link to reset your password.")
        } catch let error as APIError {
            status = .error(error.message)
        } catch {
            logger.error("Requesting a password reset failed: \(error.localizedDescription)")
            status = .error("We couldn’t send the link. Try again in a moment.")
        }
    }
}
