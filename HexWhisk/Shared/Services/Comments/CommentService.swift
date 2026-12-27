//
//  CommentService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Comments and replies (`/recipes/:id/comments`, `/comments/*`).
protocol CommentService: Sendable {
    /// Top-level comments, newest first, each with its replies.
    func fetchComments(for recipeID: Recipe.ID) async throws -> [RecipeComment]
    func postComment(_ text: String, on recipeID: Recipe.ID, replyingTo parentID: RecipeComment.ID?) async throws -> RecipeComment
    func setLiked(_ isLiked: Bool, commentID: RecipeComment.ID) async throws -> LikeState
    func deleteComment(id: RecipeComment.ID) async throws
}
