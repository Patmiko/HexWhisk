//
//  RecipeSearchViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Testing
@testable import HexWhisk

@MainActor
struct RecipeSearchViewModelTests {
    @Test func searchAsksTheServer() async throws {
        let server = StubServer(json: "[]")
        let viewModel = RecipeSearchViewModel(route: RecipeSearchRoute(query: "miso", tag: .vegetarian))

        await viewModel.search(using: APIRecipeService(client: server.client))

        let request = try #require(server.lastPathAndQuery)
        #expect(request.contains("q=miso"))
        #expect(request.contains("tags=vegetarian"))
        #expect(request.contains("sort=mostLoved"))
        #expect(viewModel.state.value?.isEmpty == true)
    }
}
