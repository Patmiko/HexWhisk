//
//  RecipeMedia.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// One photo or video in a recipe's gallery.
struct RecipeMedia: Identifiable, Hashable, Decodable {
    let id: String
    let kind: MediaKind
    let url: URL
    /// The still frame shown for a video before it plays; `nil` for photos.
    let thumbnailURL: URL?

    init(id: String, kind: MediaKind, url: URL, thumbnailURL: URL?) {
        self.id = id
        self.kind = kind
        self.url = url
        self.thumbnailURL = thumbnailURL
    }

    private enum CodingKeys: String, CodingKey {
        case id
        case kind = "type"
        case url
        case thumbnailURL = "thumbnailUrl"
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        kind = try container.decode(MediaKind.self, forKey: .kind)
        let path = try container.decode(String.self, forKey: .url)
        guard let url = decoder.mediaURL(from: path) else {
            throw DecodingError.dataCorruptedError(forKey: .url, in: container, debugDescription: "Invalid media path \(path)")
        }
        self.url = url
        thumbnailURL = decoder.mediaURL(from: try container.decodeIfPresent(String.self, forKey: .thumbnailURL))
    }
}
