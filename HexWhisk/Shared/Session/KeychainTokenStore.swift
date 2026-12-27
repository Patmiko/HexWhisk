//
//  KeychainTokenStore.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import OSLog
import Security

/// Stores the access token in the Keychain, never in `UserDefaults`.
///
/// The token is read once at launch and kept in memory; an expired token is never handed out.
final class KeychainTokenStore: TokenStore {
    private let service: String
    private let account = "accessToken"
    private var token: String?
    private let logger = Logger.app("Session")

    init(service: String = Bundle.main.bundleIdentifier ?? "HexWhisk") {
        self.service = service
        token = readToken()
    }

    var accessToken: String? {
        guard let token else { return nil }
        if let claims = AccessTokenClaims(token: token), claims.isExpired() {
            return nil
        }
        return token
    }

    func save(_ token: String) throws {
        deleteToken()
        var query = baseQuery
        query[kSecValueData as String] = Data(token.utf8)
        query[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        let status = SecItemAdd(query as CFDictionary, nil)
        guard status == errSecSuccess else {
            logger.error("Saving the token failed with status \(status)")
            throw KeychainError(status: status)
        }
        self.token = token
    }

    func clear() {
        deleteToken()
        token = nil
    }

    private var baseQuery: [String: Any] {
        [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
    }

    private func readToken() -> String? {
        var query = baseQuery
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        guard status == errSecSuccess, let data = result as? Data else {
            if status != errSecItemNotFound {
                logger.error("Reading the token failed with status \(status)")
            }
            return nil
        }
        return String(data: data, encoding: .utf8)
    }

    private func deleteToken() {
        let status = SecItemDelete(baseQuery as CFDictionary)
        if status != errSecSuccess && status != errSecItemNotFound {
            logger.error("Deleting the token failed with status \(status)")
        }
    }
}
