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
    private(set) var isLiked = false

    init(recipe: Recipe) {
        self.recipe = recipe
        servings = recipe.servings
    }

    var likeCount: Int {
        recipe.likeCount + (isLiked ? 1 : 0)
    }

    var ingredientsText: String {
        let factor = Double(servings) / Double(max(recipe.servings, 1))
        return recipe.ingredients
            .map { $0.scaled(by: factor).displayText }
            .joined(separator: " · ")
    }

    func toggleLike() {
        isLiked.toggle()
    }
}
