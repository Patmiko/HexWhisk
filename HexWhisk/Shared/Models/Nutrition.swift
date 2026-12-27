//
//  Nutrition.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

struct Nutrition: Codable, Hashable {
    let calories: Int
    let proteinGrams: Int
    let carbsGrams: Int
    let fatGrams: Int
}

extension Nutrition {
    /// `true` when the recipe came without nutrition, so screens can hide it instead of showing zeros.
    var isEmpty: Bool {
        calories == 0 && proteinGrams == 0 && carbsGrams == 0 && fatGrams == 0
    }

    /// The values for `count` servings of this size, e.g. per serving × 4.
    func times(_ count: Int) -> Nutrition {
        Nutrition(
            calories: calories * count,
            proteinGrams: proteinGrams * count,
            carbsGrams: carbsGrams * count,
            fatGrams: fatGrams * count
        )
    }
}
