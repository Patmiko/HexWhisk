//
//  IngredientDraft.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation

/// One ingredient row in the share form, kept as typed until the recipe is sent.
struct IngredientDraft: Identifiable, Hashable {
    let id = UUID()
    var amountText = ""
    var unitText = ""
    var name = ""

    // The backend's limits for one ingredient.
    private static let amountRange = 0.0...100_000.0
    private static let maxUnitLength = 20
    private static let maxNameLength = 100

    /// A row with nothing typed in is skipped, not reported as a mistake.
    var isEmpty: Bool {
        trimmedAmount.isEmpty && trimmedUnit.isEmpty && trimmedName.isEmpty
    }

    /// What's wrong with the row, or `nil` when it can be sent.
    func problem(locale: Locale = .current) -> String? {
        if !trimmedAmount.isEmpty, amount(locale: locale) == nil {
            return "Amount must be a number above 0, like 2 or 1.5."
        }
        if trimmedUnit.count > Self.maxUnitLength {
            return "Unit can be at most \(Self.maxUnitLength) characters."
        }
        if trimmedName.isEmpty {
            return "Name is required."
        }
        if trimmedName.count > Self.maxNameLength {
            return "Name can be at most \(Self.maxNameLength) characters."
        }
        return nil
    }

    /// The ingredient to send. An empty amount means "to taste"; an empty unit (or "piece")
    /// means a countable item, like "2 eggs".
    func ingredient(locale: Locale = .current) -> Ingredient? {
        guard problem(locale: locale) == nil else { return nil }
        return Ingredient(
            amount: amount(locale: locale),
            unit: trimmedUnit.isEmpty ? .pieces : IngredientUnit(rawValue: trimmedUnit),
            name: trimmedName
        )
    }

    /// Reads the amount in the user's locale, so "1,5" works in Poland.
    private func amount(locale: Locale) -> Double? {
        guard let value = try? Double(trimmedAmount, format: .number.locale(locale)),
              value > Self.amountRange.lowerBound, value <= Self.amountRange.upperBound else {
            return nil
        }
        return value
    }

    private var trimmedAmount: String { amountText.trimmingCharacters(in: .whitespaces) }
    private var trimmedUnit: String { unitText.trimmingCharacters(in: .whitespaces) }
    private var trimmedName: String { name.trimmingCharacters(in: .whitespaces) }
}
