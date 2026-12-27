//
//  IngredientUnit.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

/// What an ingredient's amount is measured in.
///
/// The raw values match the `unit_code` values the API/database sends ("g", "ml", ...).
/// Decoding never fails: a code the app doesn't know yet becomes `.other(code)`,
/// so one unexpected unit can't break loading a whole recipe list.
enum IngredientUnit: Hashable, Codable, RawRepresentable {
    case grams
    case milliliters
    case tablespoons
    case teaspoons
    /// A countable item with no unit, like "2 eggs".
    case pieces
    /// A unit code the app doesn't recognize; kept as written.
    case other(String)

    /// Every unit the app knows how to handle, e.g. for a unit picker.
    static let knownUnits: [IngredientUnit] = [.grams, .milliliters, .tablespoons, .teaspoons, .pieces]

    init(rawValue: String) {
        switch rawValue {
        case "g": self = .grams
        case "ml": self = .milliliters
        case "tbsp": self = .tablespoons
        case "tsp": self = .teaspoons
        case "piece": self = .pieces
        default: self = .other(rawValue)
        }
    }

    var rawValue: String {
        switch self {
        case .grams: "g"
        case .milliliters: "ml"
        case .tablespoons: "tbsp"
        case .teaspoons: "tsp"
        case .pieces: "piece"
        case .other(let code): code
        }
    }

    var family: IngredientUnitFamily {
        switch self {
        case .grams: .mass
        case .milliliters: .volume
        case .tablespoons, .teaspoons: .spoon
        case .pieces: .count
        case .other: .other
        }
    }

    /// The name shown in the unit suggestions menu.
    var title: String {
        switch self {
        case .grams: "grams (g)"
        case .milliliters: "milliliters (ml)"
        case .tablespoons: "tablespoons (tbsp)"
        case .teaspoons: "teaspoons (tsp)"
        case .pieces: "pieces"
        case .other(let code): code
        }
    }

    /// The short label shown after an unconverted amount; empty for pieces.
    var label: String {
        switch self {
        case .pieces: ""
        default: rawValue
        }
    }
}
