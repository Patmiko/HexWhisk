//
//  StubURLProtocol.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Synchronization

/// Answers `URLSession` requests from a closure, so `APIClient` can be tested without a server.
final class StubURLProtocol: URLProtocol {
    struct Stub: Sendable {
        var statusCode = 200
        var headers: [String: String] = [:]
        var body = Data()
        var error: URLError?
    }

    typealias Handler = @Sendable (URLRequest) -> Stub

    private static let handler = Mutex<Handler?>(nil)
    private static let requests = Mutex<[URLRequest]>([])

    /// A session whose requests are answered by `handler`.
    static func session(answering handler: @escaping Handler) -> URLSession {
        self.handler.withLock { $0 = handler }
        requests.withLock { $0.removeAll() }
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [StubURLProtocol.self]
        return URLSession(configuration: configuration)
    }

    /// Requests the stub has received since the last `session(answering:)`.
    static var receivedRequests: [URLRequest] {
        requests.withLock { $0 }
    }

    override class func canInit(with request: URLRequest) -> Bool { true }

    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        Self.requests.withLock { $0.append(request) }
        guard let handler = Self.handler.withLock({ $0 }), let url = request.url else {
            client?.urlProtocol(self, didFailWithError: URLError(.unknown))
            return
        }
        let stub = handler(request)
        if let error = stub.error {
            client?.urlProtocol(self, didFailWithError: error)
            return
        }
        guard let response = HTTPURLResponse(url: url, statusCode: stub.statusCode, httpVersion: "HTTP/1.1", headerFields: stub.headers) else {
            client?.urlProtocol(self, didFailWithError: URLError(.badServerResponse))
            return
        }
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: stub.body)
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}
}
