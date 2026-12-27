//
//  SampleAuthService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Signs in anyone, for previews and tests.
struct SampleAuthService: AuthService {
    private let delay: Duration = .milliseconds(300)

    func login(email: String, password: String) async throws -> String {
        try await Task.sleep(for: delay)
        return "sample-token"
    }

    func register(email: String, password: String, name: String) async throws -> String {
        try await Task.sleep(for: delay)
        return "Check your inbox to verify your email."
    }

    func resendVerification(email: String) async throws -> String {
        try await Task.sleep(for: delay)
        return "If that account needs verifying, we sent a new link."
    }

    func forgotPassword(email: String) async throws -> String {
        try await Task.sleep(for: delay)
        return "If that email has an account, we sent a reset link."
    }
}
