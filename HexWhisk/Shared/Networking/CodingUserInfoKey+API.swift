//
//  CodingUserInfoKey+API.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

extension CodingUserInfoKey {
    /// The server address that relative media paths (`/media/recipes/x.jpg`) are resolved against while decoding.
    static let mediaBaseURL: CodingUserInfoKey = {
        guard let key = CodingUserInfoKey(rawValue: "mediaBaseURL") else {
            preconditionFailure("The media base URL coding key is invalid.")
        }
        return key
    }()
}
