//
//  CheckInboxViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class CheckInboxViewModel {
    let email: String
    private(set) var isResending = false
    private(set) var status: AuthStatus?

    private let logger = Logger.app("Auth")

    init(email: String) {
        self.email = email
    }

    func resend(using auth: any AuthService) async {
        isResending = true
        status = nil
        defer { isResending = false }

        do {
            status = .info(try await auth.resendVerification(email: email))
        } catch let error as APIError {
            status = .error(error.message)
        } catch {
            logger.error("Resending verification failed: \(error.localizedDescription)")
            status = .error("We couldn’t send the email. Try again in a moment.")
        }
    }
}
