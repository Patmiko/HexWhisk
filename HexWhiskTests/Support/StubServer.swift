//
//  StubServer.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
@testable import HexWhisk

/// A fake backend for one test: an `APIClient` whose requests are answered by `handler`.
@MainActor
struct StubServer {
    let client: APIClient
    let tokens: StaticTokenProvider
    private let host = "\(UUID().uuidString.lowercased()).test"

    init(token: String? = nil, handler: @escaping StubURLProtocol.Handler) {
        StubURLProtocol.register(host: host, handler: handler)
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [StubURLProtocol.self]
        var components = URLComponents()
        components.scheme = "http"
        components.host = host
        tokens = StaticTokenProvider(accessToken: token)
        client = APIClient(
            configuration: APIConfiguration(baseURL: components.url ?? URL.temporaryDirectory),
            tokenProvider: tokens,
            session: URLSession(configuration: configuration)
        )
    }

    /// Answers every request with the same JSON.
    init(token: String? = nil, json: String, statusCode: Int = 200) {
        self.init(token: token) { _ in StubURLProtocol.Stub(statusCode: statusCode, body: Data(json.utf8)) }
    }

    var requests: [URLRequest] {
        StubURLProtocol.requests(for: host)
    }

    var lastRequest: URLRequest? {
        requests.last
    }

    /// The path and query of the last request, e.g. `/recipes?sort=newest`.
    var lastPathAndQuery: String? {
        guard let url = lastRequest?.url else { return nil }
        return url.query().map { "\(url.path())?\($0)" } ?? url.path()
    }

    var lastJSONBody: [String: Any]? {
        guard let body = lastRequest?.httpBody else { return nil }
        return (try? JSONSerialization.jsonObject(with: body)) as? [String: Any]
    }
}
