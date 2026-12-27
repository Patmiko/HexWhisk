//
//  DiscoverViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Observation
import OSLog

@Observable
final class DiscoverViewModel {
    private(set) var state: LoadState<[Recipe]> = .loading
    var searchText = ""

    private let logger = Logger.app("Discover")

    func featuredRecipe(in recipes: [Recipe]) -> Recipe? {
        recipes.max { $0.likeCount < $1.likeCount }
    }

    func freshRecipes(in recipes: [Recipe]) -> [Recipe] {
        let featuredID = featuredRecipe(in: recipes)?.id
        return recipes
            .filter { $0.id != featuredID }
            .sorted { $0.createdAt > $1.createdAt }
    }

    /// Keeps the current list on screen while it reloads.
    func load(using service: any RecipeService) async {
        do {
            state = .loaded(try await service.fetchRecipes(RecipeQuery()))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading recipes failed: \(error.localizedDescription)")
            state = .failed("We couldn’t load recipes. Check your connection and try again.")
        }
    }
}
