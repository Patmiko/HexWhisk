//
//  RecipeDraft.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


import Foundation

/// A recipe the cook is about to publish.
struct RecipeDraft: Hashable {
    let title: String
    let photoData: Data?
    let servings: Int
    let cookTimeMinutes: Int
    let tags: [RecipeTag]
    let ingredients: [Ingredient]
    let steps: [String]
    let nutritionPerServing: Nutrition
}
