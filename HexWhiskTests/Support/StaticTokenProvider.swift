//
//  StaticTokenProvider.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

@testable import HexWhisk

@MainActor
final class StaticTokenProvider: AccessTokenProvider {
    var accessToken: String?

    init(accessToken: String?) {
        self.accessToken = accessToken
    }
}
