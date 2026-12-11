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
        RecipeDetailViewModel(recipe: SampleData.misoNoodles, measurementSystem: .metric, servings: 2)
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
