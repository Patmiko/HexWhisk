//
//  StubURLProtocol.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//


import Foundation
import Synchronization

/// Answers `URLSession` requests from closures, so `APIClient` can be tested without a server.
///
/// Each `StubServer` registers itself under its own made-up host, so suites running in parallel
/// never see each other's requests.
final class StubURLProtocol: URLProtocol {
    struct Stub: Sendable {
        var statusCode = 200
        var headers: [String: String] = [:]
        var body = Data()
        var error: URLError?
    }

    typealias Handler = @Sendable (URLRequest) -> Stub

    private struct Route {
        let handler: Handler
        var requests: [URLRequest] = []
    }

    private static let routes = Mutex<[String: Route]>([:])

    static func register(host: String, handler: @escaping Handler) {
        routes.withLock { $0[host] = Route(handler: handler) }
    }

    static func requests(for host: String) -> [URLRequest] {
        routes.withLock { $0[host]?.requests ?? [] }
    }

    override class func canInit(with request: URLRequest) -> Bool { true }

    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        let request = Self.withBody(request)
        guard let url = request.url, let host = url.host(),
              let handler = Self.routes.withLock({ routes -> Handler? in
                  routes[host]?.requests.append(request)
                  return routes[host]?.handler
              })
        else {
            client?.urlProtocol(self, didFailWithError: URLError(.unsupportedURL))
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

    /// `URLSession` hands protocols the body as a stream; read it back into `httpBody` so tests can inspect it.
    private static func withBody(_ request: URLRequest) -> URLRequest {
        guard request.httpBody == nil, let stream = request.httpBodyStream else { return request }
        var request = request
        var body = Data()
        stream.open()
        defer { stream.close() }
        var buffer = [UInt8](repeating: 0, count: 16_384)
        while stream.hasBytesAvailable {
            let count = stream.read(&buffer, maxLength: buffer.count)
            guard count > 0 else { break }
            body.append(buffer, count: count)
        }
        request.httpBody = body
        return request
    }
}
