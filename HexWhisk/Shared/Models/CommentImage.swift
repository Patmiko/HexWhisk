//
//  CommentImage.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

struct CommentImage: Identifiable, Hashable, Decodable {
    let id: String
    let url: URL

    init(id: String, url: URL) {
        self.id = id
        self.url = url
    }

    private enum CodingKeys: String, CodingKey {
        case id, url
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        let path = try container.decode(String.self, forKey: .url)
        guard let url = decoder.mediaURL(from: path) else {
            throw DecodingError.dataCorruptedError(forKey: .url, in: container, debugDescription: "Invalid image path \(path)")
        }
        self.url = url
    }
}
