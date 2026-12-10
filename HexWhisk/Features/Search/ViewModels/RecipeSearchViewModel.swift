//
//  RecipeSearchViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class RecipeSearchViewModel {
    private(set) var state: LoadState<[Recipe]> = .loading
    var query: String
    var selectedTags: Set<RecipeTag>
    var sortOrder: RecipeSortOrder = .mostLoved

    private let logger = Logger.app("Search")

    init(route: RecipeSearchRoute) {
        query = route.query
        selectedTags = route.tag.map { [$0] } ?? []
    }

    var heading: String {
        let trimmedQuery = query.trimmingCharacters(in: .whitespaces)
        return trimmedQuery.isEmpty ? "Find something wicked." : "A little \(trimmedQuery.lowercased()) magic."
    }

    /// Selected tags first, then the rest, so active filters stay at the front.
    var orderedTags: [RecipeTag] {
        RecipeTag.allCases.filter { selectedTags.contains($0) } + RecipeTag.allCases.filter { !selectedTags.contains($0) }
    }

    func results(in recipes: [Recipe]) -> [Recipe] {
        let trimmedQuery = query.trimmingCharacters(in: .whitespaces)
        let matches = recipes.filter { recipe in
            let matchesQuery = trimmedQuery.isEmpty
                || recipe.title.localizedCaseInsensitiveContains(trimmedQuery)
                || recipe.creator.name.localizedCaseInsensitiveContains(trimmedQuery)
            return matchesQuery && selectedTags.isSubset(of: Set(recipe.tags))
        }
        switch sortOrder {
        case .mostLoved: return matches.sorted { $0.likeCount > $1.likeCount }
        case .quickest: return matches.sorted { $0.cookTimeMinutes < $1.cookTimeMinutes }
        case .newest: return matches.sorted { $0.createdAt > $1.createdAt }
        }
    }

    func toggle(_ tag: RecipeTag) {
        if selectedTags.contains(tag) {
            selectedTags.remove(tag)
        } else {
            selectedTags.insert(tag)
        }
    }

    func load(using service: any RecipeService) async {
        guard state.value == nil else { return }
        do {
            state = .loaded(try await service.fetchRecipes(RecipeQuery()))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Search failed: \(error.localizedDescription)")
            state = .failed("We couldn’t search recipes right now. Try again in a moment.")
        }
    }
}
