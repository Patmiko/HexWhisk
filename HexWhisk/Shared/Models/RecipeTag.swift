//
//  RecipeTag.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

enum RecipeTag: String, Codable, CaseIterable, Hashable {
    case quick
    case vegetarian
    case sweet
    case spicy
    case highProtein
    case dinner

    var title: String {
        switch self {
        case .quick: "Quick"
        case .vegetarian: "Vegetarian"
        case .sweet: "Sweet"
        case .spicy: "Spicy"
        case .highProtein: "High protein"
        case .dinner: "Dinner"
        }
    }
}
