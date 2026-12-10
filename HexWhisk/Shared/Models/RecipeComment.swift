//
//  RecipeComment.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


import Foundation

struct RecipeComment: Identifiable, Hashable, Decodable {
    let id: String
    /// The comment this one replies to; `nil` for a top-level comment.
    let parentID: String?
    let author: Creator
    let text: String
    let createdAt: Date
    var likeCount: Int
    var isLiked: Bool
    let images: [CommentImage]
    let mentionedName: String?
    var replies: [RecipeComment]

    init(
        id: String,
        parentID: String? = nil,
        author: Creator,
        text: String,
        createdAt: Date,
        likeCount: Int,
        isLiked: Bool,
        images: [CommentImage] = [],
        mentionedName: String?,
        replies: [RecipeComment]
    ) {
        self.id = id
        self.parentID = parentID
        self.author = author
        self.text = text
        self.createdAt = createdAt
        self.likeCount = likeCount
        self.isLiked = isLiked
        self.images = images
        self.mentionedName = mentionedName
        self.replies = replies
    }

    private enum CodingKeys: String, CodingKey {
        case id
        case parentID = "parentId"
        case author, text, createdAt, likeCount, isLiked, images, mentionedName, replies
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        parentID = try container.decodeIfPresent(String.self, forKey: .parentID)
        author = try container.decode(Creator.self, forKey: .author)
        text = try container.decode(String.self, forKey: .text)
        createdAt = try container.decode(Date.self, forKey: .createdAt)
        likeCount = try container.decode(Int.self, forKey: .likeCount)
        isLiked = try container.decodeIfPresent(Bool.self, forKey: .isLiked) ?? false
        images = try container.decodeIfPresent([CommentImage].self, forKey: .images) ?? []
        mentionedName = try container.decodeIfPresent(String.self, forKey: .mentionedName)
        replies = try container.decodeIfPresent([RecipeComment].self, forKey: .replies) ?? []
    }
}
