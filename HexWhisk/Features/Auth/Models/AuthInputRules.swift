//
//  AuthInputRules.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// The same limits the backend checks, applied before sending so mistakes show up at once.
enum AuthInputRules {
    static let passwordLength = 8...72
    static let nicknameMaxLength = 40

    /// A light check: the server does the real validation.
    static func isPlausibleEmail(_ email: String) -> Bool {
        let parts = email.split(separator: "@", omittingEmptySubsequences: false)
        return parts.count == 2 && !parts[0].isEmpty && parts[1].contains(".") && !email.contains(" ")
    }

    static func trimmedEmail(_ email: String) -> String {
        email.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}
