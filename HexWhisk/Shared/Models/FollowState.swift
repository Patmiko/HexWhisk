//
//  FollowState.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// The server's answer to following or unfollowing a cook.
struct FollowState: Decodable, Hashable {
    let isFollowing: Bool
    let followerCount: Int
}
