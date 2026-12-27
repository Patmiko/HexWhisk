//
//  TokenStore.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Keeps the access token between launches.
protocol TokenStore: AccessTokenProvider {
    func save(_ token: String) throws
    func clear()
}
