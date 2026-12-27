//
//  CreatorProfile.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


/// A cook's profile. A private profile seen by someone else carries only `creator` and `isPublic`,
/// so everything else is optional.
struct CreatorProfile: Hashable, Decodable {
    let creator: Creator
    let isPublic: Bool
    /// Only sent for your own profile.
    let email: String?
    let location: String?
    let bio: String?
    let recipeCount: Int?
    var followerCount: Int?
    let followingCount: Int?
    /// Whether the signed-in viewer follows this cook; `nil` on your own profile or when signed out.
    var isFollowing: Bool?

    init(
        creator: Creator,
        isPublic: Bool = true,
        email: String? = nil,
        location: String? = nil,
        bio: String? = nil,
        recipeCount: Int? = nil,
        followerCount: Int? = nil,
        followingCount: Int? = nil,
        isFollowing: Bool? = nil
    ) {
        self.creator = creator
        self.isPublic = isPublic
        self.email = email
        self.location = location
        self.bio = bio
        self.recipeCount = recipeCount
        self.followerCount = followerCount
        self.followingCount = followingCount
        self.isFollowing = isFollowing
    }

    /// `true` when the server hid the details because the profile is private.
    var isHidden: Bool {
        !isPublic && recipeCount == nil
    }
}
