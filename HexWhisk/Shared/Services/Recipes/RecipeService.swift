//
//  RecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Recipes, likes and saves (`/recipes/*`).
protocol RecipeService: Sendable {
    func fetchRecipes(_ query: RecipeQuery) async throws -> [Recipe]
    func fetchRecipe(id: Recipe.ID) async throws -> Recipe
    /// The signed-in cook's saved recipes, newest first.
    func fetchSaved() async throws -> [Recipe]
    func setLiked(_ isLiked: Bool, recipeID: Recipe.ID) async throws -> LikeState
    /// Returns whether the recipe is saved now.
    func setSaved(_ isSaved: Bool, recipeID: Recipe.ID) async throws -> Bool
    /// Publishes a new recipe and returns it as the server stored it.
    func shareRecipe(_ draft: RecipeDraft) async throws -> Recipe
    /// Adds a photo or video (with its thumbnail) to the end of the gallery; returns the updated recipe.
    func addMedia(_ media: DraftMedia, to recipeID: Recipe.ID) async throws -> Recipe
    /// Puts the gallery in this order; the first item becomes the cover.
    func reorderMedia(_ mediaIDs: [RecipeMedia.ID], recipeID: Recipe.ID) async throws -> Recipe
    func deleteRecipe(id: Recipe.ID) async throws
}
