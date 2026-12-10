//
//  LikeState.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// The server's answer to liking or unliking a recipe or comment.
struct LikeState: Decodable, Hashable {
    let isLiked: Bool
    let likeCount: Int
}
