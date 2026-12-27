//
//  ShareRecipeViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct ShareRecipeViewModelTests {
    private func filledForm() -> ShareRecipeViewModel {
        let viewModel = ShareRecipeViewModel()
        viewModel.title = "Toast"
        viewModel.servingsText = "2"
        viewModel.cookTimeText = "10"
        viewModel.ingredients = [IngredientDraft(amountText: "2", unitText: "", name: "eggs")]
        viewModel.preparationText = "Toast it."
        return viewModel
    }

    @Test func stepsDropEmptyLinesAndNumbering() {
        let steps = ShareRecipeViewModel.steps(in: "1. Fry the tofu\n\n2) Whisk the sauce\n  Serve  ")

        #expect(steps == ["Fry the tofu", "Whisk the sauce", "Serve"])
    }

    @Test func aFilledFormNeedsNoHint() {
        #expect(filledForm().shareHint == nil)
    }

    @Test func hintListsWhatIsMissing() {
        let viewModel = filledForm()
        viewModel.servingsText = ""
        viewModel.cookTimeText = ""

        #expect(viewModel.shareHint == "Add servings (1–50) and a cook time in minutes to share.")
    }

    @Test func hintPointsAtBrokenIngredients() {
        let viewModel = filledForm()
        viewModel.ingredients.append(IngredientDraft(amountText: "abc", unitText: "", name: "flour"))

        #expect(viewModel.shareHint == "Fix the ingredients marked in red.")
    }

    @Test func emptyIngredientRowsAreIgnored() {
        let viewModel = filledForm()
        viewModel.ingredients.append(IngredientDraft())

        #expect(viewModel.canShare)
    }

    @Test func aBrokenIngredientRowBlocksSharing() {
        let viewModel = filledForm()
        viewModel.ingredients.append(IngredientDraft(amountText: "abc", unitText: "", name: "flour"))

        #expect(!viewModel.canShare)
    }

    @Test func mapsTheCooksOrderOntoServerMedia() throws {
        let url = URL.temporaryDirectory
        let picked = [
            DraftMedia(kind: .video, imageData: Data(), videoURL: url, mimeType: "video/mp4", filename: "video.mp4"),
            DraftMedia(kind: .image, imageData: Data(), videoURL: nil, mimeType: "image/png", filename: "photo.png"),
            DraftMedia(kind: .image, imageData: Data(), videoURL: nil, mimeType: "image/png", filename: "photo.png"),
        ]
        // The server lists photos first, then videos.
        let recipe = Recipe(
            id: "r1",
            title: "Toast",
            creator: SampleData.mika,
            media: [
                RecipeMedia(id: "p1", kind: .image, url: url, thumbnailURL: nil),
                RecipeMedia(id: "p2", kind: .image, url: url, thumbnailURL: nil),
                RecipeMedia(id: "v1", kind: .video, url: url, thumbnailURL: nil),
            ],
            cookTimeMinutes: 10,
            difficulty: .easy,
            servings: 2,
            tags: [],
            nutritionPerServing: Nutrition(calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0),
            ingredients: [],
            steps: [],
            likeCount: 0,
            commentCount: 0,
            createdAt: .now
        )

        #expect(ShareRecipeViewModel.serverOrder(of: picked, in: recipe) == ["v1", "p1", "p2"])
    }
}
