//
//  Ingredient.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct Ingredient: Codable, Hashable {
    let amount: Double
    let unit: String
    let name: String

    func scaled(by factor: Double) -> Ingredient {
        Ingredient(amount: amount * factor, unit: unit, name: name)
    }

    var displayText: String {
        let formattedAmount = amount.formatted(.number.precision(.fractionLength(0...1)))
        return unit.isEmpty ? "\(formattedAmount) \(name)" : "\(formattedAmount)\(unit) \(name)"
    }
}
