//
//  RecipeDetailViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Testing
@testable import HexWhisk

@MainActor
struct RecipeDetailViewModelTests {
    private func viewModel() -> RecipeDetailViewModel {
        RecipeDetailViewModel(recipe: SampleData.misoNoodles, measurementSystem: .metric)
    }

    @Test func startsAtTheRecipesOwnServings() {
        #expect(viewModel().servings == SampleData.misoNoodles.servings)
    }

    @Test func totalNutritionFollowsTheServings() {
        let viewModel = viewModel()
        viewModel.servings = 4

        let perServing = SampleData.misoNoodles.nutritionPerServing
        #expect(viewModel.totalNutrition.calories == perServing.calories * 4)
        #expect(viewModel.totalNutrition.proteinGrams == perServing.proteinGrams * 4)
    }

    @Test func zeroNutritionCountsAsEmpty() {
        #expect(Nutrition(calories: 0, proteinGrams: 0, carbsGrams: 0, fatGrams: 0).isEmpty)
        #expect(!SampleData.misoNoodles.nutritionPerServing.isEmpty)
    }

    @Test func likeUsesTheServerCount() async {
        let server = StubServer(json: #"{"isLiked":true,"likeCount":500}"#)
        let viewModel = viewModel()

        await viewModel.toggleLike(using: APIRecipeService(client: server.client))

        #expect(viewModel.recipe.isLiked)
        #expect(viewModel.recipe.likeCount == 500)
    }

    @Test func failedLikeIsUndone() async {
        let server = StubServer(json: #"{"message":"Down"}"#, statusCode: 500)
        let viewModel = viewModel()

        await viewModel.toggleLike(using: APIRecipeService(client: server.client))

        #expect(!viewModel.recipe.isLiked)
        #expect(viewModel.recipe.likeCount == SampleData.misoNoodles.likeCount)
    }
}
