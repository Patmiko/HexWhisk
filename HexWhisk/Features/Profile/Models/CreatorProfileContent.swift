//
//  CreatorProfileContent.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

/// What another cook's profile screen shows.
enum CreatorProfileContent {
    /// A public profile (or your own) with the cook's recipes.
    case visible(CreatorProfile, recipes: [Recipe])
    /// A private profile: the server sends only who it is.
    case hidden(CreatorProfile)
}
