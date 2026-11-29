//
//  CreatorProfile.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

struct CreatorProfile: Codable, Hashable {
    let creator: Creator
    let email: String
    let location: String
    let bio: String
    let recipeCount: Int
    let followerCount: Int
    let followingCount: Int
}
