//
//  SavedViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class SavedViewModel {
    private(set) var state: LoadState<[Recipe]> = .loading
    var query = ""
    var selectedTag: RecipeTag?

    private let logger = Logger.app("Saved")

    func savedRecipes(in recipes: [Recipe], savedIDs: Set<Recipe.ID>) -> [Recipe] {
        recipes.filter { savedIDs.contains($0.id) }
    }

    func visibleRecipes(in saved: [Recipe]) -> [Recipe] {
        let trimmedQuery = query.trimmingCharacters(in: .whitespaces)
        return saved.filter { recipe in
            let matchesQuery = trimmedQuery.isEmpty || recipe.title.localizedCaseInsensitiveContains(trimmedQuery)
            let matchesTag = selectedTag.map { recipe.tags.contains($0) } ?? true
            return matchesQuery && matchesTag
        }
    }

    func availableTags(in saved: [Recipe]) -> [RecipeTag] {
        let tags = Set(saved.flatMap(\.tags))
        return RecipeTag.allCases.filter { tags.contains($0) }
    }

    func toggle(_ tag: RecipeTag) {
        selectedTag = selectedTag == tag ? nil : tag
    }

    /// Reloads on every visit, so recipes saved on other screens show up. The store takes the
    /// server's list too, which keeps the bookmarks right if something was saved on another device.
    func load(using service: any RecipeService, savedRecipes: SavedRecipesStore) async {
        do {
            let recipes = try await service.fetchSaved()
            savedRecipes.replace(with: recipes)
            state = .loaded(recipes)
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading saved recipes failed: \(error.localizedDescription)")
            state = .failed("We couldn’t open your spellbook. Try again in a moment.")
        }
    }
}
