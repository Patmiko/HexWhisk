//
//  APIConfiguration.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// Where the backend lives. The address is set once, as `APIBaseURL` in Info.plist.
///
/// The Simulator reaches a backend running on the Mac at `localhost`. A physical iPhone needs
/// the Mac's LAN address instead (for example `http://192.168.1.20:3000`).
struct APIConfiguration {
    let baseURL: URL

    init(baseURL: URL) {
        self.baseURL = baseURL
    }

    /// Reads `APIBaseURL` from Info.plist, falling back to the local development server.
    init(bundle: Bundle = .main) {
        let configured = bundle.object(forInfoDictionaryKey: Self.infoDictionaryKey) as? String
        if let configured, let url = URL(string: configured), url.scheme != nil {
            baseURL = url
        } else {
            baseURL = Self.localServer
        }
    }

    /// The full address of an API path such as `/recipes`.
    func url(for path: String, queryItems: [URLQueryItem] = []) -> URL {
        let url = baseURL.appending(path: path)
        return queryItems.isEmpty ? url : url.appending(queryItems: queryItems)
    }

    /// Turns a file path from the API (`/media/recipes/x.jpg`) into a full URL. Absolute URLs pass through.
    func mediaURL(_ path: String?) -> URL? {
        guard let path, !path.isEmpty else { return nil }
        if let absolute = URL(string: path), absolute.scheme != nil {
            return absolute
        }
        return baseURL.appending(path: path)
    }

    private static let infoDictionaryKey = "APIBaseURL"

    private static let localServer: URL = {
        guard let url = URL(string: "http://localhost:3000") else {
            preconditionFailure("The built-in development server URL is invalid.")
        }
        return url
    }()
}
