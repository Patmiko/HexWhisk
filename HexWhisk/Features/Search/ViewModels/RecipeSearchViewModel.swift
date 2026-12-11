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

    /// What the server searches for. The view reruns the search whenever it changes.
    var recipeQuery: RecipeQuery {
        RecipeQuery(text: query, tags: selectedTags, sortOrder: sortOrder)
    }

    func toggle(_ tag: RecipeTag) {
        if selectedTags.contains(tag) {
            selectedTags.remove(tag)
        } else {
            selectedTags.insert(tag)
        }
    }

    /// The first search runs at once. Later ones wait until typing pauses; a newer search
    /// cancels the waiting one, so only the last change reaches the server.
    func search(using service: any RecipeService) async {
        if state.value != nil {
            do {
                try await Task.sleep(for: .milliseconds(300))
            } catch {
                return
            }
        }
        await load(using: service)
    }

    /// Keeps the previous results on screen while the new ones load.
    func load(using service: any RecipeService) async {
        do {
            state = .loaded(try await service.fetchRecipes(recipeQuery))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Search failed: \(error.localizedDescription)")
            state = .failed("We couldn’t search recipes right now. Try again in a moment.")
        }
    }
}
