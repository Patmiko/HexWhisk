//
//  Creator.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


import Foundation

struct Creator: Identifiable, Hashable, Decodable {
    let id: String
    let name: String
    let handle: String
    /// `nil` when the cook hasn't set an avatar.
    let avatarURL: URL?

    init(id: String, name: String, handle: String, avatarURL: URL?) {
        self.id = id
        self.name = name
        self.handle = handle
        self.avatarURL = avatarURL
    }

    private enum CodingKeys: String, CodingKey {
        case id, name, handle
        case avatarURL = "avatarUrl"
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        name = try container.decode(String.self, forKey: .name)
        handle = try container.decode(String.self, forKey: .handle)
        avatarURL = decoder.mediaURL(from: try container.decodeIfPresent(String.self, forKey: .avatarURL))
    }
}
