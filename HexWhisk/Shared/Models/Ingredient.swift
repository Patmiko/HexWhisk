//
//  Ingredient.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct Ingredient: Codable, Hashable {
    /// `nil` for amounts like "salt to taste", matching a nullable quantity in the database.
    let amount: Double?
    let unit: IngredientUnit
    let name: String

    init(amount: Double?, unit: IngredientUnit, name: String) {
        self.amount = amount
        self.unit = unit
        self.name = name
    }

    private enum CodingKeys: String, CodingKey {
        case amount, unit, name
    }

    /// The API sends `unit: null` for countable items ("2 eggs"), which the app calls `.pieces`.
    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        amount = try container.decodeIfPresent(Double.self, forKey: .amount)
        unit = try container.decodeIfPresent(IngredientUnit.self, forKey: .unit) ?? .pieces
        name = try container.decode(String.self, forKey: .name)
    }

    /// Writes `.pieces` back as `unit: null`, the way the API stores it.
    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(amount, forKey: .amount)
        try container.encode(unit == .pieces ? nil : unit.rawValue, forKey: .unit)
        try container.encode(name, forKey: .name)
    }

    /// Scales the stored amount; the unit stays as authored, conversion happens only for display.
    func scaled(by factor: Double) -> Ingredient {
        Ingredient(amount: amount.map { $0 * factor }, unit: unit, name: name)
    }

    func displayText(in system: MeasurementSystem, locale: Locale = .current) -> String {
        guard let amount else { return name }

        switch unit.family {
        case .mass:
            let mass = Measurement(value: amount, unit: UnitMass.grams)
            let converted = mass.converted(to: system.preferredMassUnit(for: mass))
            return "\(Self.format(converted, locale: locale)) \(name)"
        case .volume:
            let volume = Measurement(value: amount, unit: UnitVolume.milliliters)
            let converted = volume.converted(to: system.preferredVolumeUnit(for: volume))
            return "\(Self.format(converted, locale: locale)) \(name)"
        case .spoon, .other:
            return "\(Self.format(amount, locale: locale)) \(unit.label) \(name)"
        case .count:
            return "\(Self.format(amount, locale: locale)) \(name)"
        }
    }

    /// Up to 3 significant digits: "14.1", "400", and small amounts stay visible ("0.07", not "0").
    private static let numberStyle = FloatingPointFormatStyle<Double>.number.precision(.significantDigits(1...3))

    private static func format<UnitType: Dimension>(_ measurement: Measurement<UnitType>, locale: Locale) -> String {
        // Foundation abbreviates cups to a bare "c", so cups are written out ("1.25 cups").
        let width: Measurement<UnitType>.FormatStyle.UnitWidth =
            measurement.unit == UnitVolume.cups ? .wide : .abbreviated
        // `.asProvided` shows exactly the unit we converted to, instead of the device region's choice.
        return measurement.formatted(
            .measurement(width: width, usage: .asProvided, numberFormatStyle: numberStyle)
                .locale(locale)
        )
    }

    private static func format(_ amount: Double, locale: Locale) -> String {
        amount.formatted(numberStyle.locale(locale))
    }
}
