//
//  Decoder+MediaURL.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

extension Decoder {
    /// Turns a media path from the API into a full URL, using the base URL `JSONDecoder.api(mediaBaseURL:)` stored.
    /// Absolute URLs pass through; `nil` or an empty path gives `nil`.
    func mediaURL(from path: String?) -> URL? {
        guard let path, !path.isEmpty else { return nil }
        if let absolute = URL(string: path), absolute.scheme != nil {
            return absolute
        }
        guard let baseURL = userInfo[.mediaBaseURL] as? URL else { return nil }
        return baseURL.appending(path: path)
    }
}
