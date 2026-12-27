//
//  IngredientDraftTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct IngredientDraftTests {
    private let polish = Locale(identifier: "pl_PL")

    @Test func readsAPolishDecimalComma() {
        let draft = IngredientDraft(amountText: "1,5", unitText: "tbsp", name: "miso")

        #expect(draft.ingredient(locale: polish) == Ingredient(amount: 1.5, unit: .tablespoons, name: "miso"))
    }

    @Test func emptyAmountMeansToTaste() {
        let draft = IngredientDraft(amountText: "", unitText: "", name: "salt")

        #expect(draft.ingredient(locale: polish) == Ingredient(amount: nil, unit: .pieces, name: "salt"))
    }

    @Test(arguments: ["0", "-2", "abc", "100001"])
    func rejectsAmountsTheServerWouldRefuse(amount: String) {
        let draft = IngredientDraft(amountText: amount, unitText: "g", name: "flour")

        #expect(draft.problem(locale: polish) != nil)
        #expect(draft.ingredient(locale: polish) == nil)
    }

    @Test(arguments: [
        ("g", IngredientUnit.grams),
        ("", .pieces),
        ("piece", .pieces),
        ("pinch", .other("pinch")),
    ])
    func mapsUnits(text: String, unit: IngredientUnit) {
        let draft = IngredientDraft(amountText: "1", unitText: text, name: "x")

        #expect(draft.ingredient(locale: polish)?.unit == unit)
    }

    @Test func rejectsLongUnitsAndMissingNames() {
        #expect(IngredientDraft(amountText: "1", unitText: String(repeating: "u", count: 21), name: "x").problem() != nil)
        #expect(IngredientDraft(amountText: "1", unitText: "g", name: "  ").problem() == "Name is required.")
    }

    @Test func blankRowCountsAsEmpty() {
        #expect(IngredientDraft(amountText: " ", unitText: "", name: "").isEmpty)
    }
}
