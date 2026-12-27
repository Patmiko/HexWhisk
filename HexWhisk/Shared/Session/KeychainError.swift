//
//  KeychainError.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// A Keychain call that failed, with its `OSStatus` for the logs.
struct KeychainError: Error, Equatable {
    let status: OSStatus
}
