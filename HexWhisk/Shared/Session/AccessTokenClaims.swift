//
//  AccessTokenClaims.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// The parts of the backend's JWT the app reads: only when it expires.
///
/// The app never trusts these claims for security (the server checks the signature);
/// it only uses `exp` to log out on time, because endpoints with optional sign-in quietly
/// treat an expired token as no token instead of answering `401`.
struct AccessTokenClaims: Decodable {
    let expiresAt: Date

    private enum CodingKeys: String, CodingKey {
        case expiresAt = "exp"
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        expiresAt = Date(timeIntervalSince1970: try container.decode(Double.self, forKey: .expiresAt))
    }

    /// Reads the middle (payload) part of a JWT. `nil` when the token isn't a JWT.
    init?(token: String) {
        let parts = token.split(separator: ".")
        guard parts.count == 3, let payload = Self.base64URLDecoded(parts[1]),
              let claims = try? JSONDecoder().decode(Self.self, from: payload)
        else { return nil }
        self = claims
    }

    /// Whether the token has expired, counting a small margin so a request doesn't leave just before it does.
    func isExpired(at date: Date = .now, margin: Duration = .seconds(30)) -> Bool {
        date.addingTimeInterval(Double(margin.components.seconds)) >= expiresAt
    }

    private static func base64URLDecoded(_ text: Substring) -> Data? {
        var base64 = String(text).replacing("-", with: "+").replacing("_", with: "/")
        base64 += String(repeating: "=", count: (4 - base64.count % 4) % 4)
        return Data(base64Encoded: base64)
    }
}
