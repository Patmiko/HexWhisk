//
//  SettingsViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Testing
@testable import HexWhisk

@MainActor
struct SettingsViewModelTests {
    @Test func wrongPasswordKeepsTheAccount() async {
        let server = StubServer(json: #"{"message":"Password is incorrect"}"#, statusCode: 403)
        let session = SessionStore.preview()
        let viewModel = SettingsViewModel()
        viewModel.deletePassword = "nope"

        let isDeleted = await viewModel.deleteAccount(session: session, profiles: APIProfileService(client: server.client))

        #expect(!isDeleted)
        #expect(session.isLoggedIn)
        #expect(viewModel.message == "That password isn’t right, so your account is still here.")
        #expect(viewModel.deletePassword.isEmpty)
    }

    @Test func deletingLogsOut() async {
        let session = SessionStore.preview()
        let viewModel = SettingsViewModel()

        let isDeleted = await viewModel.deleteAccount(session: session, profiles: SampleProfileService())

        #expect(isDeleted)
        #expect(!session.isLoggedIn)
    }

    @Test func failedVisibilityChangeRollsBack() async {
        let server = StubServer(json: #"{"message":"Down"}"#, statusCode: 500)
        let viewModel = SettingsViewModel()

        await viewModel.setPublic(false, session: SessionStore.preview(), profiles: APIProfileService(client: server.client))

        #expect(viewModel.pendingIsPublic == nil)
        #expect(viewModel.message != nil)
        #expect(server.lastJSONBody?["isPublic"] as? Bool == false)
    }
}
