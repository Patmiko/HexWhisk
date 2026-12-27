//
//  CreatorProfileViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct CreatorProfileViewModelTests {
    @Test func privateProfileSkipsTheRecipes() async {
        let privateProfile = #"{"creator":{"id":"c1","name":"Jules","handle":"jules","avatarUrl":null},"isPublic":false}"#
        let server = StubServer(json: privateProfile)
        let viewModel = CreatorProfileViewModel(creator: SampleData.jules)

        await viewModel.load(profiles: APIProfileService(client: server.client), recipes: APIRecipeService(client: server.client))

        guard case .hidden = viewModel.state.value else {
            Issue.record("Expected the private layout")
            return
        }
        #expect(server.requests.count == 1)
    }

    @Test func followUsesTheServerCount() async throws {
        let viewModel = CreatorProfileViewModel(creator: SampleData.jules)
        await viewModel.load(profiles: SampleProfileService(), recipes: SampleRecipeService())
        let server = StubServer(json: #"{"isFollowing":true,"followerCount":99}"#)

        await viewModel.setFollowing(true, profiles: APIProfileService(client: server.client), recipes: SampleRecipeService())

        guard case .visible(let profile, _) = viewModel.state.value else {
            Issue.record("Expected the public layout")
            return
        }
        #expect(profile.isFollowing == true)
        #expect(profile.followerCount == 99)
    }

    @Test func missingCookSaysSo() async {
        let server = StubServer(json: #"{"message":"Not found"}"#, statusCode: 404)
        let viewModel = CreatorProfileViewModel(creator: SampleData.jules)

        await viewModel.load(profiles: APIProfileService(client: server.client), recipes: SampleRecipeService())

        guard case .failed(let message) = viewModel.state else {
            Issue.record("Expected an error")
            return
        }
        #expect(message.contains("isn’t here anymore"))
    }
}
