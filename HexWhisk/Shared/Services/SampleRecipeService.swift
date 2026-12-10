//
//  SampleRecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct SampleRecipeService: RecipeService {
    private let delay: Duration = .milliseconds(300)

    func fetchRecipes() async throws -> [Recipe] {
        try await Task.sleep(for: delay)
        return SampleData.recipes
    }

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

    func fetchCurrentProfile() async throws -> CreatorProfile {
        try await Task.sleep(for: delay)
        return SampleData.mikaProfile
    }

    func fetchActivity() async throws -> [ProfileActivity] {
        try await Task.sleep(for: delay)
        return SampleData.activity
    }

    func shareRecipe(_ draft: RecipeDraft) async throws {
        try await Task.sleep(for: delay)
    }
}
