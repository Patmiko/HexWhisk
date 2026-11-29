//
//  RecipeDraft.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct RecipeDraft: Codable, Hashable {
    let title: String
    let photoData: Data?
    let servings: Int
    let cookTimeMinutes: Int
    let tags: [RecipeTag]
    let ingredientsText: String
    let preparationText: String
    let nutritionPerServing: Nutrition
}
