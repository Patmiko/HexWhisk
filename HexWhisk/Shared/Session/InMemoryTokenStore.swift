//
//  InMemoryTokenStore.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Keeps the token only while the app runs, for previews and tests.
final class InMemoryTokenStore: TokenStore {
    private(set) var accessToken: String?

    init(accessToken: String? = nil) {
        self.accessToken = accessToken
    }

    func save(_ token: String) {
        accessToken = token
    }

    func clear() {
        accessToken = nil
    }
}
