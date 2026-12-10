//
//  AccessTokenClaimsTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct AccessTokenClaimsTests {
    /// Builds an unsigned JWT with the given payload; the app never checks the signature.
    static func token(payload: String) -> String {
        let encoded = Data(payload.utf8).base64EncodedString()
            .replacing("+", with: "-")
            .replacing("/", with: "_")
            .replacing("=", with: "")
        return "eyJhbGciOiJIUzI1NiJ9.\(encoded).signature"
    }

    @Test func readsTheExpiry() throws {
        let claims = try #require(AccessTokenClaims(token: Self.token(payload: #"{"id":"1","exp":1796912988}"#)))

        #expect(claims.expiresAt == Date(timeIntervalSince1970: 1_796_912_988))
    }

    @Test func treatsATokenAsExpiredShortlyBeforeItEnds() throws {
        let expiry = Date(timeIntervalSince1970: 2_000_000_000)
        let claims = try #require(AccessTokenClaims(token: Self.token(payload: #"{"exp":2000000000}"#)))

        #expect(!claims.isExpired(at: expiry.addingTimeInterval(-60)))
        #expect(claims.isExpired(at: expiry.addingTimeInterval(-10)))
        #expect(claims.isExpired(at: expiry.addingTimeInterval(60)))
    }

    @Test func ignoresTokensThatAreNotJWTs() {
        #expect(AccessTokenClaims(token: "sample-token") == nil)
        #expect(AccessTokenClaims(token: "a.%%%.c") == nil)
    }

    @Test func keychainStoreNeverHandsOutAnExpiredToken() throws {
        let store = KeychainTokenStore(service: "HexWhiskTests-\(UUID().uuidString)")
        defer { store.clear() }

        try store.save(Self.token(payload: #"{"exp":1000}"#))
        #expect(store.accessToken == nil)

        let fresh = Self.token(payload: #"{"exp":4000000000}"#)
        try store.save(fresh)
        #expect(store.accessToken == fresh)
    }
}
