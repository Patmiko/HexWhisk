//
//  APIClient.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import OSLog

/// Sends `APIRequest`s to the backend: adds the access token, checks the status code (`200..<300`)
/// and decodes the JSON answer. Services use it; views and view models never do.
final class APIClient {
    let configuration: APIConfiguration
    /// Called when a signed-in request gets `401`, meaning the session has ended (or the token had
    /// already expired, so none was sent). Sign-in requests (`sendsAccessToken == false`) never call it.
    var onUnauthorized: (() -> Void)?

    private let session: URLSession
    private let tokenProvider: (any AccessTokenProvider)?
    private let decoder: JSONDecoder
    private let logger = Logger.app("Network")

    init(
        configuration: APIConfiguration = APIConfiguration(),
        tokenProvider: (any AccessTokenProvider)? = nil,
        session: URLSession = .shared
    ) {
        self.configuration = configuration
        self.tokenProvider = tokenProvider
        self.session = session
        decoder = JSONDecoder.api(mediaBaseURL: configuration.baseURL)
    }

    /// Sends the request and decodes the answer as `Response`.
    func send<Response: Decodable>(_ request: APIRequest, as type: Response.Type = Response.self) async throws -> Response {
        let data = try await data(for: request)
        do {
            return try decoder.decode(Response.self, from: data)
        } catch {
            logger.error("Decoding \(request.path, privacy: .public) failed: \(error.localizedDescription, privacy: .public)")
            throw APIError.invalidResponse
        }
    }

    /// Sends the request and ignores the answer's body.
    func send(_ request: APIRequest) async throws {
        _ = try await data(for: request)
    }

    private func data(for request: APIRequest) async throws -> Data {
        var urlRequest = URLRequest(url: configuration.url(for: request.path, queryItems: request.queryItems))
        urlRequest.httpMethod = request.method.rawValue
        urlRequest.setValue("application/json", forHTTPHeaderField: "Accept")

        let token = request.sendsAccessToken ? tokenProvider?.accessToken : nil
        if let token {
            urlRequest.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }

        let (data, response) = try await perform(urlRequest, body: request.body)
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIError.invalidResponse
        }
        logger.debug("\(request.method.rawValue, privacy: .public) \(request.path, privacy: .public) → \(httpResponse.statusCode)")

        guard (200..<300).contains(httpResponse.statusCode) else {
            let error = error(for: httpResponse, data: data)
            if case .unauthorized = error, request.sendsAccessToken {
                onUnauthorized?()
            }
            throw error
        }
        return data
    }

    private func perform(_ request: URLRequest, body: APIRequest.Body) async throws -> (Data, URLResponse) {
        var request = request
        do {
            switch body {
            case .none:
                return try await session.data(for: request)
            case .json(let data):
                request.setValue("application/json", forHTTPHeaderField: "Content-Type")
                request.httpBody = data
                return try await session.data(for: request)
            case .multipart(let form):
                request.setValue(form.contentType, forHTTPHeaderField: "Content-Type")
                let file = try await form.writeToTemporaryFile()
                defer { try? FileManager.default.removeItem(at: file) }
                return try await session.upload(for: request, fromFile: file)
            }
        } catch let error as URLError {
            throw Self.translate(error)
        }
    }

    private func error(for response: HTTPURLResponse, data: Data) -> APIError {
        let message = (try? decoder.decode(ServerErrorBody.self, from: data))?.message
        switch response.statusCode {
        case 400:
            return .validation(message ?? "Some details aren’t right. Check them and try again.")
        case 401:
            return .unauthorized(message)
        case 403:
            return .forbidden(message ?? "You’re not allowed to do that.")
        case 404:
            return .notFound
        case 409:
            return .conflict(message ?? "That conflicts with something that already exists.")
        case 413:
            return .payloadTooLarge
        case 429:
            return .rateLimited(retryAfter: Self.retryAfter(from: response))
        case 503:
            return .serviceUnavailable
        default:
            logger.error("Unexpected status \(response.statusCode) for \(response.url?.path() ?? "?", privacy: .public)")
            return .server(statusCode: response.statusCode)
        }
    }

    /// `Retry-After` in seconds, as the backend sends it.
    private static func retryAfter(from response: HTTPURLResponse) -> Duration? {
        guard let value = response.value(forHTTPHeaderField: "Retry-After"), let seconds = Int(value) else {
            return nil
        }
        return .seconds(seconds)
    }

    private static func translate(_ error: URLError) -> any Error {
        switch error.code {
        case .cancelled:
            CancellationError()
        case .notConnectedToInternet, .cannotConnectToHost, .cannotFindHost, .timedOut,
             .networkConnectionLost, .dnsLookupFailed, .internationalRoamingOff, .dataNotAllowed:
            APIError.offline
        default:
            APIError.invalidResponse
        }
    }
}
