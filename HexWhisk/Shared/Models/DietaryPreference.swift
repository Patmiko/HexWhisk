//
//  DietaryPreference.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

enum DietaryPreference: String, CaseIterable {
    case none
    case vegetarian
    case vegan
    case pescatarian

    var title: String {
        switch self {
        case .none: "None"
        case .vegetarian: "Vegetarian"
        case .vegan: "Vegan"
        case .pescatarian: "Pescatarian"
        }
    }
}
