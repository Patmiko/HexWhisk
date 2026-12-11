//
//  SettingsViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Observation
import OSLog

/// The account actions in Settings: profile visibility, password reset and deleting the account.
@Observable
final class SettingsViewModel {
    /// The visibility being sent to the server, so the toggle moves at once.
    private(set) var pendingIsPublic: Bool?
    private(set) var isDeleting = false
    var deletePassword = ""
    /// Shown in an alert: a confirmation or what went wrong.
    var message: String?

    private let logger = Logger.app("Settings")

    /// Optimistic: the toggle shows the new value until the server answers. On failure the
    /// session's profile still has the old value, so clearing the pending one rolls it back.
    func setPublic(_ isPublic: Bool, session: SessionStore, profiles: any ProfileService) async {
        pendingIsPublic = isPublic
        defer { pendingIsPublic = nil }
        do {
            session.update(try await profiles.updateMine(ProfileUpdate(isPublic: isPublic)))
        } catch {
            logger.error("Changing profile visibility failed: \(error.localizedDescription)")
            message = "We couldn’t change who sees your profile. Try again in a moment."
        }
    }

    func sendPasswordReset(to email: String, auth: any AuthService) async {
        do {
            _ = try await auth.forgotPassword(email: email)
            message = "We sent a link to \(email). Open it to choose a new password."
        } catch {
            logger.error("Sending a password reset failed: \(error.localizedDescription)")
            message = (error as? APIError)?.message ?? "We couldn’t send the email. Try again in a moment."
        }
    }

    /// Returns `true` when the account is gone and the user is logged out.
    func deleteAccount(session: SessionStore, profiles: any ProfileService) async -> Bool {
        isDeleting = true
        defer {
            isDeleting = false
            deletePassword = ""
        }
        do {
            try await profiles.deleteAccount(password: deletePassword)
            session.logout()
            return true
        } catch APIError.forbidden {
            message = "That password isn’t right, so your account is still here."
        } catch {
            logger.error("Deleting the account failed: \(error.localizedDescription)")
            message = "We couldn’t delete your account. Try again in a moment."
        }
        return false
    }
}
