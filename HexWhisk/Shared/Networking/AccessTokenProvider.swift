//
//  AccessTokenProvider.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Gives `APIClient` the current access token without it knowing where the token is stored.
protocol AccessTokenProvider: AnyObject {
    var accessToken: String? { get }
}
