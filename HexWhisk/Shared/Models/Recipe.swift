//
//  Recipe.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct Recipe: Identifiable, Codable, Hashable {
    let id: String
    let title: String
    let creator: Creator
    let photoName: String
    let cookTimeMinutes: Int
    let difficulty: Difficulty
    let servings: Int
    let tags: [RecipeTag]
    let nutritionPerServing: Nutrition
    let ingredients: [Ingredient]
    let steps: [String]
    let likeCount: Int
    let commentCount: Int
    let createdAt: Date
}
