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

        await store.setSaved(true, SampleData.misoNoodles, using: APIRecipeService(client: server.client))

        #expect(store.isSaved(SampleData.misoNoodles))
        #expect(server.lastRequest?.httpMethod == "POST")
    }

    @Test func failedSaveIsUndone() async {
        let server = StubServer(json: #"{"message":"Down"}"#, statusCode: 500)
        let store = SavedRecipesStore()

        await store.setSaved(true, SampleData.misoNoodles, using: APIRecipeService(client: server.client))

        #expect(!store.isSaved(SampleData.misoNoodles))
    }

    @Test func aListLoadedDuringASaveKeepsTheSave() async {
        // The post-login refresh can answer before the guest's save reaches the server.
        let store = SavedRecipesStore()
        var wasSavedMidway = false
        let service = MidSaveRecipeService {
            store.replace(with: [])
            wasSavedMidway = store.isSaved(SampleData.misoNoodles)
        }

        await store.setSaved(true, SampleData.misoNoodles, using: service)

        #expect(wasSavedMidway)
        #expect(store.isSaved(SampleData.misoNoodles))
    }

    @Test func savingWhatIsAlreadySavedKeepsIt() async {
        // A guest taps save, logs in, and the saved list loads before the tap runs.
        let server = StubServer(json: #"{"isSaved":true}"#)
        let store = SavedRecipesStore(savedRecipeIDs: [SampleData.misoNoodles.id])

        await store.setSaved(true, SampleData.misoNoodles, using: APIRecipeService(client: server.client))

        #expect(store.isSaved(SampleData.misoNoodles))
        #expect(server.lastRequest?.httpMethod == "POST")
    }

    @Test func refreshTakesTheServerList() async {
        let store = SavedRecipesStore(savedRecipeIDs: ["stale"])

        await store.refresh(using: SampleRecipeService())

        #expect(store.savedRecipeIDs == SampleData.savedRecipeIDs)
    }
}
