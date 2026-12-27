//
//  SessionStore+Preview.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

extension SessionStore {
    /// A session backed by the sample services, for previews.
    static func preview(isLoggedIn: Bool = true) -> SessionStore {
        SessionStore(
            tokens: InMemoryTokenStore(accessToken: isLoggedIn ? "sample-token" : nil),
            auth: SampleAuthService(),
            profiles: SampleProfileService()
        )
    }
}
