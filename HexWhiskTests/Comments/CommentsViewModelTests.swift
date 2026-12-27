//
//  CommentsViewModelTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Testing
@testable import HexWhisk

@MainActor
struct CommentsViewModelTests {
    private func loadedViewModel() async -> CommentsViewModel {
        let viewModel = CommentsViewModel(recipe: SampleData.misoNoodles)
        await viewModel.load(using: SampleCommentService())
        return viewModel
    }

    @Test func newCommentGoesFirst() async {
        let viewModel = await loadedViewModel()
        viewModel.draft = "Hello"

        await viewModel.send(using: SampleCommentService())

        #expect(viewModel.state.value?.first?.text == "Hello")
        #expect(viewModel.commentCount == SampleData.misoNoodles.commentCount + 1)
        #expect(viewModel.draft.isEmpty)
    }

    @Test func failedSendKeepsTheDraftAndExplains() async {
        let server = StubServer(json: #"{"message":"Down"}"#, statusCode: 500)
        let viewModel = await loadedViewModel()
        viewModel.draft = "Hello"

        await viewModel.send(using: APICommentService(client: server.client))

        #expect(viewModel.draft == "Hello")
        #expect(viewModel.errorMessage != nil)
    }

    @Test func deletingRemovesTheCommentAndItsReplies() async throws {
        let viewModel = await loadedViewModel()
        let comment = try #require(viewModel.state.value?.first)

        await viewModel.delete(comment, using: SampleCommentService())

        #expect(viewModel.state.value?.contains { $0.id == comment.id } == false)
        #expect(viewModel.commentCount == SampleData.misoNoodles.commentCount - 1 - comment.replies.count)
    }

    @Test func failedLikeIsUndone() async throws {
        let server = StubServer(json: #"{"message":"Down"}"#, statusCode: 500)
        let viewModel = await loadedViewModel()
        let comment = try #require(viewModel.state.value?.first)

        await viewModel.toggleLike(comment, using: APICommentService(client: server.client))

        #expect(viewModel.state.value?.first == comment)
    }
}
