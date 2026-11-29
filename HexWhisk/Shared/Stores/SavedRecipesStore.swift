//
//  SavedRecipesStore.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Observation

@Observable
final class SavedRecipesStore {
    private(set) var savedRecipeIDs: Set<Recipe.ID>

    init(savedRecipeIDs: Set<Recipe.ID> = SampleData.savedRecipeIDs) {
        self.savedRecipeIDs = savedRecipeIDs
    }

    func isSaved(_ recipe: Recipe) -> Bool {
        savedRecipeIDs.contains(recipe.id)
    }

    func toggle(_ recipe: Recipe) {
        if savedRecipeIDs.contains(recipe.id) {
            savedRecipeIDs.remove(recipe.id)
        } else {
            savedRecipeIDs.insert(recipe.id)
        }
    }
}
