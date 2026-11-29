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

    var servings: Int? { Int(servingsText) }
    var cookTimeMinutes: Int? { Int(cookTimeText) }

    var nutritionPerServing: Nutrition {
        Nutrition(
            calories: Int(caloriesText) ?? 0,
            proteinGrams: Int(proteinText) ?? 0,
            carbsGrams: Int(carbsText) ?? 0,
            fatGrams: Int(fatText) ?? 0
        )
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
            && !isSharing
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
        do {
            photoData = try await photoItem.loadTransferable(type: Data.self)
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
            ingredientsText: ingredientsText,
            preparationText: preparationText,
            nutritionPerServing: nutritionPerServing
        )
        do {
            try await service.shareRecipe(draft)
            return true
        } catch {
            logger.error("Sharing a recipe failed: \(error.localizedDescription)")
            errorMessage = "Your recipe couldn’t be shared. Try again in a moment."
            return false
        }
    }
}
