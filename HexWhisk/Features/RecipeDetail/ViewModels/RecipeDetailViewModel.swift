//
//  RecipeDetailViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Observation

@Observable
final class RecipeDetailViewModel {
    let recipe: Recipe
    var servings: Int
    /// Starts from the Settings value; the recipe's picker can override it for this screen only.
    var measurementSystem: MeasurementSystem
    private(set) var isLiked = false

    init(recipe: Recipe, measurementSystem: MeasurementSystem) {
        self.recipe = recipe
        self.measurementSystem = measurementSystem
        servings = recipe.servings
    }

    var likeCount: Int {
        recipe.likeCount + (isLiked ? 1 : 0)
    }

    /// Scales for the chosen servings first, then converts to the chosen system.
    var ingredientsText: String {
        let factor = Double(servings) / Double(max(recipe.servings, 1))
        return recipe.ingredients
            .map { $0.scaled(by: factor).displayText(in: measurementSystem) }
            .joined(separator: " · ")
    }

    func toggleLike() {
        isLiked.toggle()
    }
}
