//
//  MidSaveRecipeService.swift
//  HexWhiskTests
//

@testable import HexWhisk

/// Runs `duringSave` while a save is on its way to the server, so a test can do something
/// (like load the saved list) at exactly that moment. Everything else is `SampleRecipeService`.
struct MidSaveRecipeService: RecipeService {
    let duringSave: @MainActor @Sendable () -> Void
    private let base = SampleRecipeService()

    init(duringSave: @escaping @MainActor @Sendable () -> Void) {
        self.duringSave = duringSave
    }

    func setSaved(_ isSaved: Bool, recipeID: Recipe.ID) async throws -> Bool {
        duringSave()
        return isSaved
    }

    func fetchRecipes(_ query: RecipeQuery) async throws -> [Recipe] { try await base.fetchRecipes(query) }
    func fetchRecipe(id: Recipe.ID) async throws -> Recipe { try await base.fetchRecipe(id: id) }
    func fetchSaved() async throws -> [Recipe] { try await base.fetchSaved() }
    func setLiked(_ isLiked: Bool, recipeID: Recipe.ID) async throws -> LikeState {
        try await base.setLiked(isLiked, recipeID: recipeID)
    }
    func shareRecipe(_ draft: RecipeDraft) async throws -> Recipe { try await base.shareRecipe(draft) }
    func addMedia(_ media: DraftMedia, to recipeID: Recipe.ID) async throws -> Recipe {
        try await base.addMedia(media, to: recipeID)
    }
    func reorderMedia(_ mediaIDs: [RecipeMedia.ID], recipeID: Recipe.ID) async throws -> Recipe {
        try await base.reorderMedia(mediaIDs, recipeID: recipeID)
    }
    func deleteRecipe(id: Recipe.ID) async throws { try await base.deleteRecipe(id: id) }
}
