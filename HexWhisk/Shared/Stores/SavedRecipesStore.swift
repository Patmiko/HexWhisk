//
//  SavedRecipesStore.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Observation
import OSLog

/// Which recipes the signed-in cook has saved. Every bookmark in the app reads from here,
/// so saving on one screen shows up on all of them.
@Observable
final class SavedRecipesStore {
    private(set) var savedRecipeIDs: Set<Recipe.ID>

    private let logger = Logger.app("Saved")

    init(savedRecipeIDs: Set<Recipe.ID> = []) {
        self.savedRecipeIDs = savedRecipeIDs
    }

    func isSaved(_ recipe: Recipe) -> Bool {
        savedRecipeIDs.contains(recipe.id)
    }

    /// Takes the server's saved list as the truth.
    func replace(with recipes: [Recipe]) {
        savedRecipeIDs = Set(recipes.map(\.id))
    }

    /// Loads the saved list after login or launch. On failure the bookmarks just stay as they are.
    func refresh(using service: any RecipeService) async {
        do {
            replace(with: try await service.fetchSaved())
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading saved recipes failed: \(error.localizedDescription)")
        }
    }

    func clear() {
        savedRecipeIDs = []
    }

    /// Flips the bookmark at once, then asks the server and puts it back if the call fails.
    func toggle(_ recipe: Recipe, using service: any RecipeService) async {
        let shouldSave = !isSaved(recipe)
        setSaved(shouldSave, for: recipe.id)
        do {
            setSaved(try await service.setSaved(shouldSave, recipeID: recipe.id), for: recipe.id)
        } catch {
            logger.error("Saving a recipe failed: \(error.localizedDescription)")
            setSaved(!shouldSave, for: recipe.id)
        }
    }

    private func setSaved(_ isSaved: Bool, for recipeID: Recipe.ID) {
        if isSaved {
            savedRecipeIDs.insert(recipeID)
        } else {
            savedRecipeIDs.remove(recipeID)
        }
    }
}
