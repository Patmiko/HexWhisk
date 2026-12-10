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

    func load(using service: any RecipeService) async {
        guard state.value == nil else { return }
        do {
            state = .loaded(try await service.fetchRecipes(RecipeQuery()))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading saved recipes failed: \(error.localizedDescription)")
            state = .failed("We couldn’t open your spellbook. Try again in a moment.")
        }
    }
}
