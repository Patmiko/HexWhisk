//
//  RegisterViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class RegisterViewModel {
    var email = ""
    var nickname = ""
    var password = ""
    var repeatedPassword = ""
    private(set) var isSubmitting = false
    private(set) var status: AuthStatus?

    private let logger = Logger.app("Auth")

    /// What's wrong with the form right now, shown under it before the user even taps Register.
    var problem: String? {
        if !email.isEmpty && !AuthInputRules.isPlausibleEmail(AuthInputRules.trimmedEmail(email)) {
            return "That email address doesn’t look right."
        }
        if nickname.count > AuthInputRules.nicknameMaxLength {
            return "Keep your nickname under \(AuthInputRules.nicknameMaxLength) characters."
        }
        if !password.isEmpty && !AuthInputRules.passwordLength.contains(password.count) {
            let range = AuthInputRules.passwordLength
            return "Use \(range.lowerBound)–\(range.upperBound) characters for your password."
        }
        if !repeatedPassword.isEmpty && password != repeatedPassword {
            return "The passwords don’t match."
        }
        return nil
    }

    var canRegister: Bool {
        problem == nil
            && !email.isEmpty
            && !nickname.trimmingCharacters(in: .whitespaces).isEmpty
            && !password.isEmpty
            && password == repeatedPassword
            && !isSubmitting
    }

    /// Returns the email the verification link went to, or `nil` when registering failed.
    func register(using auth: any AuthService) async -> String? {
        guard canRegister else { return nil }
        isSubmitting = true
        status = nil
        defer { isSubmitting = false }

        let trimmedEmail = AuthInputRules.trimmedEmail(email)
        do {
            _ = try await auth.register(
                email: trimmedEmail,
                password: password,
                name: nickname.trimmingCharacters(in: .whitespaces)
            )
            return trimmedEmail
        } catch APIError.conflict {
            status = .error("An account with this email already exists. Try logging in.")
        } catch APIError.serviceUnavailable {
            status = .error("We couldn’t send the verification email. Try again later.")
        } catch let error as APIError {
            status = .error(error.message)
        } catch {
            logger.error("Registering failed: \(error.localizedDescription)")
            status = .error("We couldn’t create your account. Try again in a moment.")
        }
        return nil
    }
}
