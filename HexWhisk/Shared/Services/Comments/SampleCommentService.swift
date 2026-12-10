//
//  SampleCommentService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// Answers from `SampleData`, for previews and tests.
struct SampleCommentService: CommentService {
    private let delay: Duration = .milliseconds(300)

    func fetchComments(for recipeID: Recipe.ID) async throws -> [RecipeComment] {
        try await Task.sleep(for: delay)
        return recipeID == SampleData.misoNoodles.id ? SampleData.misoComments : []
    }

    func postComment(_ text: String, on recipeID: Recipe.ID, replyingTo parentID: RecipeComment.ID?) async throws -> RecipeComment {
        try await Task.sleep(for: delay)
        return RecipeComment(
            id: UUID().uuidString,
            parentID: parentID,
            author: SampleData.mika,
            text: text,
            createdAt: .now,
            likeCount: 0,
            isLiked: false,
            mentionedName: nil,
            replies: []
        )
    }

    func setLiked(_ isLiked: Bool, commentID: RecipeComment.ID) async throws -> LikeState {
        try await Task.sleep(for: delay)
        return LikeState(isLiked: isLiked, likeCount: isLiked ? 1 : 0)
    }

    func deleteComment(id: RecipeComment.ID) async throws {
        try await Task.sleep(for: delay)
    }
}
