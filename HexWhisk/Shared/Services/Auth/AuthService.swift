//
//  AuthService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Signing in and creating accounts (`/auth/*`).
protocol AuthService: Sendable {
    /// Returns the access token.
    func login(email: String, password: String) async throws -> String
    /// Creates an account and sends a verification email. Returns the server's message for the user.
    func register(email: String, password: String, name: String) async throws -> String
    func resendVerification(email: String) async throws -> String
    func forgotPassword(email: String) async throws -> String
}
