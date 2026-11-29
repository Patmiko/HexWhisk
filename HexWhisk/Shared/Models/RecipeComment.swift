//
//  RecipeComment.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct RecipeComment: Identifiable, Codable, Hashable {
    let id: String
    let author: Creator
    let text: String
    let createdAt: Date
    var likeCount: Int
    var isLiked: Bool
    let photoName: String?
    let mentionedName: String?
    var replies: [RecipeComment]
}
