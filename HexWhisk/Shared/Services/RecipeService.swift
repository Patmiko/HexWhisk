//
//  RecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

protocol RecipeService: Sendable {
    func fetchRecipes() async throws -> [Recipe]
    func fetchComments(for recipeID: Recipe.ID) async throws -> [RecipeComment]
    func postComment(_ text: String, on recipeID: Recipe.ID, replyingTo parentID: RecipeComment.ID?) async throws -> RecipeComment
    func fetchCurrentProfile() async throws -> CreatorProfile
    func fetchActivity() async throws -> [ProfileActivity]
    func shareRecipe(_ draft: RecipeDraft) async throws
}
