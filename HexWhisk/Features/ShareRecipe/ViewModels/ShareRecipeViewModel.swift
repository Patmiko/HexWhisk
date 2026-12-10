//
//  ShareRecipeViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

import Foundation
import Observation
import OSLog
import PhotosUI
import SwiftUI

@Observable
final class ShareRecipeViewModel {
    var title = ""
    var servingsText = ""
    var cookTimeText = ""
    var selectedTags: [RecipeTag] = []
    var ingredientsText = ""
    var preparationText = ""
    var caloriesText = ""
    var proteinText = ""
    var carbsText = ""
    var fatText = ""
    var photoItem: PhotosPickerItem?
    private(set) var photoData: Data?
    private(set) var isSharing = false
    private(set) var errorMessage: String?

    private let logger = Logger.app("ShareRecipe")

    var availableTags: [RecipeTag] {
        RecipeTag.allCases.filter { !selectedTags.contains($0) }
    }

    // Upper limits keep values realistic and stop `recipeTotalText` from overflowing `Int`
    // (which would crash) when someone pastes a huge number.
    private static let servingsRange = 1...50
    private static let cookTimeRange = 1...1_440
    private static let nutritionRange = 0...9_999

    var servings: Int? { Self.number(from: servingsText, in: Self.servingsRange) }
    var cookTimeMinutes: Int? { Self.number(from: cookTimeText, in: Self.cookTimeRange) }

    /// Nutrition is optional: an empty field counts as 0, anything out of range as invalid.
    private var nutritionValues: [Int?] {
        [caloriesText, proteinText, carbsText, fatText].map { text in
            text.trimmingCharacters(in: .whitespaces).isEmpty ? 0 : Self.number(from: text, in: Self.nutritionRange)
        }
    }

    private var isNutritionValid: Bool {
        !nutritionValues.contains(nil)
    }

    var nutritionPerServing: Nutrition {
        let values = nutritionValues.map { $0 ?? 0 }
        return Nutrition(calories: values[0], proteinGrams: values[1], carbsGrams: values[2], fatGrams: values[3])
    }

    var recipeTotalText: String {
        let perServing = nutritionPerServing
        let count = max(servings ?? 1, 1)
        return "Recipe total: \(perServing.calories * count) kcal · \(perServing.proteinGrams * count)g P · \(perServing.carbsGrams * count)g C · \(perServing.fatGrams * count)g F"
    }

    var canShare: Bool {
        !title.trimmingCharacters(in: .whitespaces).isEmpty
            && (servings ?? 0) > 0
            && (cookTimeMinutes ?? 0) > 0
            && !ingredientsText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && !preparationText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
            && isNutritionValid
            && !isSharing
    }

    /// The non-empty, trimmed lines of a multi-line field.
    private static func lines(in text: String) -> [String] {
        text.split(whereSeparator: \.isNewline)
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
    }

    /// A whole number from user input, or `nil` when it isn't one or falls outside `range`.
    private static func number(from text: String, in range: ClosedRange<Int>) -> Int? {
        guard let value = Int(text.trimmingCharacters(in: .whitespaces)), range.contains(value) else {
            return nil
        }
        return value
    }

    func add(_ tag: RecipeTag) {
        selectedTags.append(tag)
    }

    func remove(_ tag: RecipeTag) {
        selectedTags.removeAll { $0 == tag }
    }

    func removePhoto() {
        photoItem = nil
        photoData = nil
    }

    func loadPhoto() async {
        guard let photoItem else { return }
        errorMessage = nil
        do {
            let data = try await photoItem.loadTransferable(type: Data.self)
            // A newer pick cancels this load; don't let a slow old photo overwrite it.
            guard !Task.isCancelled else { return }
            guard let data else {
                errorMessage = "That photo format isn’t supported. Try another one."
                return
            }
            photoData = data
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading the cover photo failed: \(error.localizedDescription)")
            errorMessage = "That photo couldn’t be loaded. Try another one."
        }
    }

    /// Returns `true` when the recipe was shared and the screen can close.
    func share(using service: any RecipeService) async -> Bool {
        guard canShare, let servings, let cookTimeMinutes else { return false }
        isSharing = true
        errorMessage = nil
        defer { isSharing = false }

        let draft = RecipeDraft(
            title: title.trimmingCharacters(in: .whitespaces),
            photoData: photoData,
            servings: servings,
            cookTimeMinutes: cookTimeMinutes,
            tags: selectedTags,
            ingredients: Self.lines(in: ingredientsText).map { Ingredient(amount: nil, unit: .pieces, name: $0) },
            steps: Self.lines(in: preparationText),
            nutritionPerServing: nutritionPerServing
        )
        do {
            _ = try await service.shareRecipe(draft)
            return true
        } catch {
            logger.error("Sharing a recipe failed: \(error.localizedDescription)")
            errorMessage = "Your recipe couldn’t be shared. Try again in a moment."
            return false
        }
    }
}
