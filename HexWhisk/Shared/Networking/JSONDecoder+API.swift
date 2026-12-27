//
//  JSONDecoder+API.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

extension JSONDecoder {
    /// Reads the backend's JSON. Dates arrive as ISO 8601 with milliseconds (`2026-12-07T20:25:00.000Z`),
    /// which the built-in `.iso8601` strategy rejects, so both forms are accepted.
    /// Media paths in the JSON are resolved against `mediaBaseURL`.
    static func api(mediaBaseURL: URL? = nil) -> JSONDecoder {
        let decoder = JSONDecoder()
        if let mediaBaseURL {
            decoder.userInfo[.mediaBaseURL] = mediaBaseURL
        }
        decoder.dateDecodingStrategy = .custom { decoder in
            let container = try decoder.singleValueContainer()
            let text = try container.decode(String.self)
            if let date = try? Date.ISO8601FormatStyle(includingFractionalSeconds: true).parse(text) {
                return date
            }
            if let date = try? Date.ISO8601FormatStyle().parse(text) {
                return date
            }
            throw DecodingError.dataCorruptedError(
                in: container,
                debugDescription: "Expected an ISO 8601 date, got \(text)"
            )
        }
        return decoder
    }
}
