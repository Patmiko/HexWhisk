//
//  APIError.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// Everything that can go wrong talking to the backend, each with a message fit to show the user.
enum APIError: Error, Equatable {
    /// 401: wrong email or password, or the session ended.
    case unauthorized(String?)
    /// 403: not allowed, with the server's reason (for example an unverified or disabled account).
    case forbidden(String)
    /// 404
    case notFound
    /// 409: for example a handle or email that is already taken.
    case conflict(String)
    /// 413: a file larger than the server accepts.
    case payloadTooLarge
    /// 429, with how long to wait when the server says so.
    case rateLimited(retryAfter: Duration?)
    /// 400: the server rejected the input, with its reason.
    case validation(String)
    /// 503: for example the verification email couldn't be sent.
    case serviceUnavailable
    /// Any other unexpected status.
    case server(statusCode: Int)
    /// No connection to the server.
    case offline
    /// The response wasn't what the app expected (not HTTP, or JSON it can't read).
    case invalidResponse

    var message: String {
        switch self {
        case .unauthorized(let reason):
            reason ?? "Your session has ended. Please log in again."
        case .forbidden(let reason), .conflict(let reason), .validation(let reason):
            reason
        case .notFound:
            "We couldn’t find that. It may have been deleted."
        case .payloadTooLarge:
            "That file is too large to upload."
        case .rateLimited(let retryAfter):
            Self.rateLimitMessage(retryAfter: retryAfter)
        case .serviceUnavailable:
            "The kitchen is busy right now. Try again in a moment."
        case .server:
            "Something went wrong on our side. Try again in a moment."
        case .offline:
            "You’re offline or the server can’t be reached. Check your connection and try again."
        case .invalidResponse:
            "We got an answer we didn’t understand. Try again in a moment."
        }
    }

    private static func rateLimitMessage(retryAfter: Duration?) -> String {
        guard let retryAfter else {
            return "Too many attempts. Try again in a little while."
        }
        let minutes = max(1, Int((Double(retryAfter.components.seconds) / 60).rounded(.up)))
        return "Too many attempts. Try again in \(minutes) \(minutes == 1 ? "minute" : "minutes")."
    }
}

extension APIError: LocalizedError {
    var errorDescription: String? { message }
}
