//
//  SampleRecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// Answers from `SampleData`, for previews and tests.
struct SampleRecipeService: RecipeService {
    private let delay: Duration = .milliseconds(300)

    func fetchRecipes(_ query: RecipeQuery) async throws -> [Recipe] {
        try await Task.sleep(for: delay)
        let text = query.text.trimmingCharacters(in: .whitespacesAndNewlines)
        let matches = SampleData.recipes.filter { recipe in
            let matchesText = text.isEmpty
                || recipe.title.localizedCaseInsensitiveContains(text)
                || recipe.creator.name.localizedCaseInsensitiveContains(text)
            let matchesAuthor = query.authorID.map { $0 == recipe.creator.id } ?? true
            return matchesText && matchesAuthor && query.tags.isSubset(of: Set(recipe.tags))
        }
        return switch query.sortOrder {
        case .mostLoved: matches.sorted { $0.likeCount > $1.likeCount }
        case .quickest: matches.sorted { $0.cookTimeMinutes < $1.cookTimeMinutes }
        case .newest: matches.sorted { $0.createdAt > $1.createdAt }
        }
    }

    func fetchRecipe(id: Recipe.ID) async throws -> Recipe {
        try await Task.sleep(for: delay)
        guard let recipe = SampleData.recipes.first(where: { $0.id == id }) else {
            throw APIError.notFound
        }
        return recipe
    }

    func fetchSaved() async throws -> [Recipe] {
        try await Task.sleep(for: delay)
        return SampleData.recipes.filter { SampleData.savedRecipeIDs.contains($0.id) }
    }

    func setLiked(_ isLiked: Bool, recipeID: Recipe.ID) async throws -> LikeState {
        let recipe = try await fetchRecipe(id: recipeID)
        return LikeState(isLiked: isLiked, likeCount: recipe.likeCount + (isLiked ? 1 : 0))
    }

    func setSaved(_ isSaved: Bool, recipeID: Recipe.ID) async throws -> Bool {
        try await Task.sleep(for: delay)
        return isSaved
    }

    func shareRecipe(_ draft: RecipeDraft) async throws -> Recipe {
        try await Task.sleep(for: delay)
        return Recipe(
            id: UUID().uuidString,
            title: draft.title,
            creator: SampleData.mika,
            cookTimeMinutes: draft.cookTimeMinutes,
            difficulty: draft.difficulty,
            servings: draft.servings,
            tags: draft.tags,
            nutritionPerServing: draft.nutritionPerServing,
            ingredients: draft.ingredients,
            steps: draft.steps,
            likeCount: 0,
            commentCount: 0,
            createdAt: .now
        )
    }

    func addMedia(_ media: DraftMedia, to recipeID: Recipe.ID) async throws -> Recipe {
        try await fetchRecipe(id: recipeID)
    }

    func reorderMedia(_ mediaIDs: [RecipeMedia.ID], recipeID: Recipe.ID) async throws -> Recipe {
        try await fetchRecipe(id: recipeID)
    }

    func deleteRecipe(id: Recipe.ID) async throws {
        try await Task.sleep(for: delay)
    }
}
