//
//  APIAuthService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

struct APIAuthService: AuthService {
    let client: APIClient

    func login(email: String, password: String) async throws -> String {
        let request = try APIRequest.json(.post, "/auth/login", body: Credentials(email: email, password: password), sendsAccessToken: false)
        let response: LoginResponse = try await client.send(request)
        return response.accessToken
    }

    func register(email: String, password: String, name: String) async throws -> String {
        let body = Registration(email: email, password: password, name: name)
        return try await message(for: APIRequest.json(.post, "/auth/register", body: body, sendsAccessToken: false))
    }

    func resendVerification(email: String) async throws -> String {
        try await message(for: APIRequest.json(.post, "/auth/resend-verification", body: EmailOnly(email: email), sendsAccessToken: false))
    }

    func forgotPassword(email: String) async throws -> String {
        try await message(for: APIRequest.json(.post, "/auth/forgot-password", body: EmailOnly(email: email), sendsAccessToken: false))
    }

    private func message(for request: APIRequest) async throws -> String {
        let response: MessageResponse = try await client.send(request)
        return response.message
    }

    private struct Credentials: Encodable {
        let email: String
        let password: String
    }

    private struct Registration: Encodable {
        let email: String
        let password: String
        let name: String
    }

    private struct EmailOnly: Encodable {
        let email: String
    }

    private struct LoginResponse: Decodable {
        let accessToken: String

        private enum CodingKeys: String, CodingKey {
            case accessToken = "access_token"
        }
    }

    private struct MessageResponse: Decodable {
        let message: String
    }
}
