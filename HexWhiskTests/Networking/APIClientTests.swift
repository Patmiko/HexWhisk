//
//  APIClientTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
@Suite(.serialized)
struct APIClientTests {
    private struct Greeting: Decodable, Equatable {
        let text: String
        let createdAt: Date
    }

    private func makeClient(
        token: String? = nil,
        answering handler: @escaping StubURLProtocol.Handler
    ) throws -> (APIClient, StaticTokenProvider) {
        let baseURL = try #require(URL(string: "http://api.test"))
        let tokens = StaticTokenProvider(accessToken: token)
        let client = APIClient(
            configuration: APIConfiguration(baseURL: baseURL),
            tokenProvider: tokens,
            session: StubURLProtocol.session(answering: handler)
        )
        return (client, tokens)
    }

    @Test func decodesJSONWithMillisecondDates() async throws {
        let (client, _) = try makeClient { _ in
            .init(body: Data(#"{"text":"hi","createdAt":"2026-12-07T20:25:00.123Z"}"#.utf8))
        }

        let greeting: Greeting = try await client.send(APIRequest(path: "/greeting"))

        #expect(greeting.text == "hi")
        // 2026-12-07T20:25:00Z is 1_796_675_100 seconds after 1970.
        #expect(abs(greeting.createdAt.timeIntervalSince1970 - 1_796_675_100.123) < 0.001)
    }

    @Test func sendsTheTokenAndQueryItems() async throws {
        let (client, _) = try makeClient(token: "abc") { _ in .init() }

        try await client.send(APIRequest(path: "/recipes", queryItems: [URLQueryItem(name: "q", value: "miso")]))

        let request = try #require(StubURLProtocol.receivedRequests.first)
        #expect(request.value(forHTTPHeaderField: "Authorization") == "Bearer abc")
        #expect(request.url?.absoluteString == "http://api.test/recipes?q=miso")
    }

    @Test func leavesTheTokenOutWhenTheRequestDoesNotWantIt() async throws {
        let (client, _) = try makeClient(token: "abc") { _ in .init() }

        try await client.send(APIRequest(method: .post, path: "/auth/login", sendsAccessToken: false))

        let request = try #require(StubURLProtocol.receivedRequests.first)
        #expect(request.value(forHTTPHeaderField: "Authorization") == nil)
    }

    @Test func reportsAnEndedSessionOnlyWhenATokenWasSent() async throws {
        var endedSessions = 0
        let (client, tokens) = try makeClient(token: "expired") { _ in
            .init(statusCode: 401, body: Data(#"{"statusCode":401,"message":"Unauthorized"}"#.utf8))
        }
        client.onUnauthorized = { endedSessions += 1 }

        await #expect(throws: APIError.unauthorized("Unauthorized")) {
            try await client.send(APIRequest(path: "/profiles/me"))
        }
        #expect(endedSessions == 1)

        tokens.accessToken = nil
        await #expect(throws: APIError.self) {
            try await client.send(APIRequest(method: .post, path: "/auth/login"))
        }
        #expect(endedSessions == 1)
    }

    @Test func joinsValidationMessages() async throws {
        let (client, _) = try makeClient { _ in
            .init(statusCode: 400, body: Data(#"{"statusCode":400,"message":["title is empty","servings must be positive"]}"#.utf8))
        }

        await #expect(throws: APIError.validation("title is empty\nservings must be positive")) {
            try await client.send(APIRequest(path: "/recipes"))
        }
    }

    @Test func readsRetryAfterOnRateLimits() async throws {
        let (client, _) = try makeClient { _ in .init(statusCode: 429, headers: ["Retry-After": "120"]) }

        await #expect(throws: APIError.rateLimited(retryAfter: .seconds(120))) {
            try await client.send(APIRequest(path: "/auth/login"))
        }
        #expect(APIError.rateLimited(retryAfter: .seconds(120)).message == "Too many attempts. Try again in 2 minutes.")
    }

    @Test(arguments: [
        (403, APIError.forbidden("Nope")),
        (404, APIError.notFound),
        (409, APIError.conflict("Nope")),
        (413, APIError.payloadTooLarge),
        (503, APIError.serviceUnavailable),
        (500, APIError.server(statusCode: 500)),
    ])
    func mapsStatusCodes(statusCode: Int, expected: APIError) async throws {
        let (client, _) = try makeClient { _ in
            .init(statusCode: statusCode, body: Data(#"{"message":"Nope"}"#.utf8))
        }

        await #expect(throws: expected) {
            try await client.send(APIRequest(path: "/anything"))
        }
    }

    @Test func treatsConnectionProblemsAsOffline() async throws {
        let (client, _) = try makeClient { _ in .init(error: URLError(.cannotConnectToHost)) }

        await #expect(throws: APIError.offline) {
            try await client.send(APIRequest(path: "/recipes"))
        }
    }

    @Test func rejectsJSONItCannotRead() async throws {
        let (client, _) = try makeClient { _ in .init(body: Data("not json".utf8)) }

        await #expect(throws: APIError.invalidResponse) {
            let _: Greeting = try await client.send(APIRequest(path: "/greeting"))
        }
    }
}
