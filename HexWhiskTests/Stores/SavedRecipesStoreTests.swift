//
//  SavedRecipesStoreTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct SavedRecipesStoreTests {
    @Test func savingCallsTheServer() async {
        let server = StubServer(json: #"{"isSaved":true}"#)
        let store = SavedRecipesStore()

        await store.toggle(SampleData.misoNoodles, using: APIRecipeService(client: server.client))

        #expect(store.isSaved(SampleData.misoNoodles))
        #expect(server.lastRequest?.httpMethod == "POST")
    }

    @Test func failedSaveIsUndone() async {
        let server = StubServer(json: #"{"message":"Down"}"#, statusCode: 500)
        let store = SavedRecipesStore()

        await store.toggle(SampleData.misoNoodles, using: APIRecipeService(client: server.client))

        #expect(!store.isSaved(SampleData.misoNoodles))
    }

    @Test func refreshTakesTheServerList() async {
        let store = SavedRecipesStore(savedRecipeIDs: ["stale"])

        await store.refresh(using: SampleRecipeService())

        #expect(store.savedRecipeIDs == SampleData.savedRecipeIDs)
    }
}
