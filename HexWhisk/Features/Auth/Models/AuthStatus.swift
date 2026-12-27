//
//  AuthStatus.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// A message under an auth form: an error, or good news such as "We sent you a link".
enum AuthStatus: Equatable {
    case error(String)
    case info(String)

    var text: String {
        switch self {
        case .error(let text), .info(let text): text
        }
    }

    var isError: Bool {
        if case .error = self { return true }
        return false
    }
}
