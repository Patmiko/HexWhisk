//
//  APICommentService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

struct APICommentService: CommentService {
    let client: APIClient

    func fetchComments(for recipeID: Recipe.ID) async throws -> [RecipeComment] {
        try await client.send(APIRequest(path: "/recipes/\(recipeID)/comments"))
    }

    func postComment(_ text: String, on recipeID: Recipe.ID, replyingTo parentID: RecipeComment.ID?) async throws -> RecipeComment {
        let body = NewComment(text: text, parentId: parentID)
        return try await client.send(APIRequest.json(.post, "/recipes/\(recipeID)/comments", body: body))
    }

    func setLiked(_ isLiked: Bool, commentID: RecipeComment.ID) async throws -> LikeState {
        try await client.send(APIRequest(method: isLiked ? .post : .delete, path: "/comments/\(commentID)/like"))
    }

    func deleteComment(id: RecipeComment.ID) async throws {
        try await client.send(APIRequest(method: .delete, path: "/comments/\(id)"))
    }

    private struct NewComment: Encodable {
        let text: String
        let parentId: String?
    }
}
