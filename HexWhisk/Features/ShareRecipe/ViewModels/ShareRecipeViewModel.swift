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
import UniformTypeIdentifiers

@Observable
final class ShareRecipeViewModel {
    var title = ""
    var servingsText = ""
    var cookTimeText = ""
    var difficulty: Difficulty = .easy
    var selectedTags: [RecipeTag] = []
    var ingredients = [IngredientDraft()]
    var preparationText = ""
    var caloriesText = ""
    var proteinText = ""
    var carbsText = ""
    var fatText = ""
    /// Bound to the photo picker. Emptied once a pick is loaded, so the next pick adds more.
    var pickerItems: [PhotosPickerItem] = []
    /// In the cook's order; the first one is the cover.
    private(set) var media: [DraftMedia] = []
    private(set) var limits = UploadLimits.fallback
    private(set) var isLoadingMedia = false
    private(set) var isSharing = false
    /// "Uploading video 2 of 3…" while sharing.
    private(set) var progressText: String?
    private(set) var errorMessage: String?
    /// Set once the recipe exists, so trying again only uploads the videos still missing.
    private var sharedRecipe: Recipe?
    private var uploadedVideoIDs: Set<DraftMedia.ID> = []

    private let logger = Logger.app("ShareRecipe")

    var availableTags: [RecipeTag] {
        RecipeTag.allCases.filter { !selectedTags.contains($0) }
    }

    // Upper limits keep values realistic and stop `recipeTotalText` from overflowing `Int`
    // (which would crash) when someone pastes a huge number.
    private static let servingsRange = 1...50
    private static let cookTimeRange = 1...1_440
    private static let nutritionRange = 0...9_999
    // The backend's limits.
    private static let ingredientCountRange = 1...100
    private static let stepCountRange = 1...50

    var servings: Int? { Self.number(from: servingsText, in: Self.servingsRange) }
    var cookTimeMinutes: Int? { Self.number(from: cookTimeText, in: Self.cookTimeRange) }

    var remainingMediaSlots: Int {
        max(limits.maxRecipeMedia - media.count, 0)
    }

    /// `true` after the recipe was shared but a video failed; the button then only finishes the upload.
    var isFinishingUpload: Bool {
        sharedRecipe != nil
    }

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
        let total = nutritionPerServing.times(max(servings ?? 1, 1))
        return "Recipe total: \(total.calories) kcal · \(total.proteinGrams)g P · \(total.carbsGrams)g C · \(total.fatGrams)g F"
    }

    /// Rows the cook typed something into; empty rows are ignored.
    private var filledIngredients: [IngredientDraft] {
        ingredients.filter { !$0.isEmpty }
    }

    private var steps: [String] {
        Self.steps(in: preparationText)
    }

    var canShare: Bool {
        guard !isSharing, !isLoadingMedia else { return false }
        if isFinishingUpload {
            return true
        }
        return !title.trimmingCharacters(in: .whitespaces).isEmpty
            && servings != nil
            && cookTimeMinutes != nil
            && Self.ingredientCountRange.contains(filledIngredients.count)
            && filledIngredients.allSatisfy { $0.problem() == nil }
            && Self.stepCountRange.contains(steps.count)
            && isNutritionValid
    }

    /// Says what still stops the recipe from being shared, so a disabled button isn't a mystery.
    /// `nil` when it can be shared, or while it's busy sharing or loading media.
    var shareHint: String? {
        guard !canShare, !isSharing, !isLoadingMedia, !isFinishingUpload else { return nil }
        var missing: [String] = []
        if title.trimmingCharacters(in: .whitespaces).isEmpty { missing.append("a name") }
        if servings == nil { missing.append("servings (1–50)") }
        if cookTimeMinutes == nil { missing.append("a cook time in minutes") }
        if filledIngredients.isEmpty { missing.append("an ingredient") }
        if steps.isEmpty { missing.append("a step") }

        var hints: [String] = []
        if !missing.isEmpty {
            hints.append("Add \(missing.formatted(.list(type: .and))) to share.")
        }
        if !filledIngredients.allSatisfy({ $0.problem() == nil }) {
            hints.append("Fix the ingredients marked in red.")
        }
        if !Self.ingredientCountRange.contains(filledIngredients.count) && !filledIngredients.isEmpty {
            hints.append("Use at most \(Self.ingredientCountRange.upperBound) ingredients.")
        }
        if steps.count > Self.stepCountRange.upperBound {
            hints.append("Use at most \(Self.stepCountRange.upperBound) steps.")
        }
        if !isNutritionValid {
            hints.append("Nutrition values must be whole numbers up to \(Self.nutritionRange.upperBound).")
        }
        return hints.isEmpty ? nil : hints.joined(separator: " ")
    }

    /// Whether closing the form would throw away something the cook typed or picked.
    var hasChanges: Bool {
        !title.trimmingCharacters(in: .whitespaces).isEmpty
            || !media.isEmpty
            || !filledIngredients.isEmpty
            || !preparationText.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
    }

    /// Deletes the copied videos when the form is thrown away.
    func discard() {
        media.forEach { $0.deleteTemporaryFile() }
        media = []
    }

    /// The row's mistake to show under it; nothing for a row that's still empty.
    func problem(for ingredient: IngredientDraft) -> String? {
        ingredient.isEmpty ? nil : ingredient.problem()
    }

    /// One step per line, without empty lines or numbering the cook typed ("1.", "2)").
    static func steps(in text: String) -> [String] {
        text.split(whereSeparator: \.isNewline)
            .map { $0.trimmingCharacters(in: .whitespaces).replacing(/^\d+[.)]\s*/, with: "") }
            .filter { !$0.isEmpty }
    }

    /// The server lists a new recipe's photos first, then its videos, each in upload order.
    /// This maps the cook's order onto those IDs: the n-th picked photo is the n-th photo on the server.
    static func serverOrder(of media: [DraftMedia], in recipe: Recipe) -> [RecipeMedia.ID]? {
        var photoIDs = recipe.media.filter { $0.kind == .image }.map(\.id)[...]
        var videoIDs = recipe.media.filter { $0.kind == .video }.map(\.id)[...]
        var order: [RecipeMedia.ID] = []
        for item in media {
            guard let id = item.kind == .video ? videoIDs.popFirst() : photoIDs.popFirst() else { return nil }
            order.append(id)
        }
        return order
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

    func addIngredient() {
        ingredients.append(IngredientDraft())
    }

    func removeIngredient(_ ingredient: IngredientDraft) {
        ingredients.removeAll { $0.id == ingredient.id }
    }

    // MARK: - Media

    /// Uses the server's limits; the built-in ones stay if the call fails.
    func loadLimits(using service: any ConfigService) async {
        do {
            limits = try await service.fetchUploadLimits()
        } catch {
            logger.error("Loading upload limits failed: \(error.localizedDescription)")
        }
    }

    func remove(_ item: DraftMedia) {
        media.removeAll { $0.id == item.id }
        item.deleteTemporaryFile()
    }

    func makeCover(_ item: DraftMedia) {
        guard let index = media.firstIndex(where: { $0.id == item.id }) else { return }
        media.insert(media.remove(at: index), at: 0)
    }

    /// Loads the picked items in order, checking each against the limits before anything is uploaded.
    func loadPickedItems() async {
        guard !pickerItems.isEmpty else { return }
        errorMessage = nil
        isLoadingMedia = true
        defer { isLoadingMedia = false }

        var items = pickerItems
        if items.count > remainingMediaSlots {
            items = Array(items.prefix(remainingMediaSlots))
            errorMessage = "Only \(limits.maxRecipeMedia) photos or videos per recipe."
        }
        for item in items {
            do {
                if let loaded = try await load(item) {
                    media.append(loaded)
                }
            } catch is CancellationError {
                return
            } catch {
                logger.error("Loading picked media failed: \(error.localizedDescription)")
                errorMessage = "That file couldn’t be loaded. Try another one."
            }
        }
        pickerItems = []
    }

    /// Returns `nil` and explains why when the item breaks a limit.
    private func load(_ item: PhotosPickerItem) async throws -> DraftMedia? {
        if item.supportedContentTypes.contains(where: { $0.conforms(to: .movie) }) {
            return try await loadVideo(item)
        }
        guard let data = try await item.loadTransferable(type: Data.self),
              let format = ImageFormat(sniffing: data),
              limits.imageTypes.contains(format.mimeType) else {
            errorMessage = "That format isn’t supported."
            return nil
        }
        guard data.count <= limits.maxImageBytes else {
            errorMessage = "This photo is larger than \(Self.megabytes(limits.maxImageBytes))."
            return nil
        }
        return DraftMedia(kind: .image, imageData: data, videoURL: nil, mimeType: format.mimeType, filename: "photo.\(format.fileExtension)")
    }

    private func loadVideo(_ item: PhotosPickerItem) async throws -> DraftMedia? {
        guard let movie = try await item.loadTransferable(type: PickedMovie.self) else {
            errorMessage = "That format isn’t supported."
            return nil
        }
        let attributes = try FileManager.default.attributesOfItem(atPath: movie.url.path(percentEncoded: false))
        let byteCount = (attributes[.size] as? Int) ?? 0
        guard let mimeType = UTType(filenameExtension: movie.url.pathExtension)?.preferredMIMEType,
              limits.videoTypes.contains(mimeType) else {
            try? FileManager.default.removeItem(at: movie.url)
            errorMessage = "That format isn’t supported."
            return nil
        }
        guard byteCount <= limits.maxVideoBytes else {
            try? FileManager.default.removeItem(at: movie.url)
            errorMessage = "This video is larger than \(Self.megabytes(limits.maxVideoBytes)). Try trimming it."
            return nil
        }
        let thumbnail = try await VideoThumbnail.jpegData(forVideoAt: movie.url)
        return DraftMedia(kind: .video, imageData: thumbnail, videoURL: movie.url, mimeType: mimeType, filename: "video.\(movie.url.pathExtension)")
    }

    private static func megabytes(_ bytes: Int) -> String {
        "\(bytes / 1_048_576) MB"
    }

    // MARK: - Sharing

    /// Creates the recipe with its photos, uploads each video with its thumbnail, then puts the
    /// gallery in the cook's order. Returns `true` when everything is up and the screen can close.
    func share(using service: any RecipeService) async -> Bool {
        guard canShare else { return false }
        isSharing = true
        errorMessage = nil
        defer {
            isSharing = false
            progressText = nil
        }

        guard var recipe = await createRecipeIfNeeded(using: service) else { return false }

        let videos = media.filter { $0.kind == .video }
        for (index, video) in videos.enumerated() where !uploadedVideoIDs.contains(video.id) {
            progressText = "Uploading video \(index + 1) of \(videos.count)…"
            do {
                recipe = try await service.addMedia(video, to: recipe.id)
                uploadedVideoIDs.insert(video.id)
            } catch {
                logger.error("Uploading a video failed: \(error.localizedDescription)")
                let missing = videos.count - uploadedVideoIDs.count
                errorMessage = "Recipe shared, but \(missing == 1 ? "1 video" : "\(missing) videos") couldn’t be uploaded. Tap the button to try again."
                return false
            }
        }

        if !videos.isEmpty, let order = Self.serverOrder(of: media, in: recipe), order != recipe.media.map(\.id) {
            do {
                _ = try await service.reorderMedia(order, recipeID: recipe.id)
            } catch {
                // Every file is up; only the order differs, which isn't worth blocking the cook for.
                logger.error("Reordering the gallery failed: \(error.localizedDescription)")
            }
        }
        media.forEach { $0.deleteTemporaryFile() }
        return true
    }

    private func createRecipeIfNeeded(using service: any RecipeService) async -> Recipe? {
        if let sharedRecipe {
            return sharedRecipe
        }
        guard let servings, let cookTimeMinutes else { return nil }
        let draft = RecipeDraft(
            title: title.trimmingCharacters(in: .whitespaces),
            photos: media.filter { $0.kind == .image },
            servings: servings,
            cookTimeMinutes: cookTimeMinutes,
            difficulty: difficulty,
            tags: selectedTags,
            ingredients: filledIngredients.compactMap { $0.ingredient() },
            steps: steps,
            nutritionPerServing: nutritionPerServing
        )
        progressText = "Sharing…"
        do {
            let recipe = try await service.shareRecipe(draft)
            sharedRecipe = recipe
            return recipe
        } catch {
            logger.error("Sharing a recipe failed: \(error.localizedDescription)")
            errorMessage = (error as? APIError)?.message ?? "Your recipe couldn’t be shared. Try again in a moment."
            return nil
        }
    }
}
