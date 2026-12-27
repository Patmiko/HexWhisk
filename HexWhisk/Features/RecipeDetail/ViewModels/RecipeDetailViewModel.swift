//
//  RecipeDetailViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Observation
import OSLog

@Observable
final class RecipeDetailViewModel {
    /// Starts as the list's copy, then is replaced by the server's fresh one (with your like).
    private(set) var recipe: Recipe
    var servings: Int
    /// Starts from the Settings value; the recipe's picker can override it for this screen only.
    var measurementSystem: MeasurementSystem

    private let logger = Logger.app("RecipeDetail")

    /// `servings` starts at the recipe's own count; the stepper scales the ingredients from there.
    init(recipe: Recipe, measurementSystem: MeasurementSystem) {
        self.recipe = recipe
        self.measurementSystem = measurementSystem
        servings = max(recipe.servings, 1)
    }

    /// Scales for the chosen servings first, then converts to the chosen system.
    var ingredientsText: String {
        let factor = Double(servings) / Double(max(recipe.servings, 1))
        return recipe.ingredients
            .map { $0.scaled(by: factor).displayText(in: measurementSystem) }
            .joined(separator: " · ")
    }

    /// Nutrition for everything you cook at the chosen servings. Per-serving values don't change with the count.
    var totalNutrition: Nutrition {
        recipe.nutritionPerServing.times(servings)
    }

    /// Refreshes the recipe. On failure the list's copy stays on screen.
    func load(using service: any RecipeService) async {
        do {
            recipe = try await service.fetchRecipe(id: recipe.id)
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading the recipe failed: \(error.localizedDescription)")
        }
    }

    /// Flips the like at once, then takes the server's count, or undoes the change if the call fails.
    func toggleLike(using service: any RecipeService) async {
        let previous = (isLiked: recipe.isLiked, likeCount: recipe.likeCount)
        let shouldLike = !recipe.isLiked
        recipe.isLiked = shouldLike
        recipe.likeCount += shouldLike ? 1 : -1
        do {
            let state = try await service.setLiked(shouldLike, recipeID: recipe.id)
            recipe.isLiked = state.isLiked
            recipe.likeCount = state.likeCount
        } catch {
            logger.error("Liking the recipe failed: \(error.localizedDescription)")
            recipe.isLiked = previous.isLiked
            recipe.likeCount = previous.likeCount
        }
    }
}
