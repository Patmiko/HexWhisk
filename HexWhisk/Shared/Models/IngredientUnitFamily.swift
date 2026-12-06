//
//  IngredientUnitFamily.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

/// Which kind of quantity a unit measures. Units only convert within their own family.
enum IngredientUnitFamily {
    /// Converts between grams, kilograms, ounces and pounds.
    case mass
    /// Converts between milliliters, liters, fluid ounces and cups.
    case volume
    /// Tablespoons and teaspoons: used in both systems, so never converted.
    case spoon
    /// Countable items like "2 eggs": no unit, nothing to convert.
    case count
    /// A unit the app doesn't know yet: shown as written, never converted.
    case other
}
