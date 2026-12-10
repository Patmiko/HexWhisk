//
//  APIServiceRequestTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

/// Checks that each API service calls the endpoint, method and body the backend expects.
@MainActor
struct APIServiceRequestTests {
    @Test func loginSendsCredentialsWithoutAToken() async throws {
        let server = StubServer(token: "old", json: #"{"access_token":"new-token"}"#)

        let token = try await APIAuthService(client: server.client).login(email: "mika@hexwhisk.app", password: "password")

        #expect(token == "new-token")
        #expect(server.lastRequest?.httpMethod == "POST")
        #expect(server.lastPathAndQuery == "/auth/login")
        #expect(server.lastRequest?.value(forHTTPHeaderField: "Authorization") == nil)
        #expect(server.lastJSONBody?["email"] as? String == "mika@hexwhisk.app")
    }

    @Test func registerReturnsTheServersMessage() async throws {
        let server = StubServer(json: #"{"message":"Check your inbox."}"#)

        let message = try await APIAuthService(client: server.client).register(email: "a@b.co", password: "secret123", name: "Ada")

        #expect(message == "Check your inbox.")
        #expect(server.lastJSONBody?["name"] as? String == "Ada")
    }

    @Test func fetchRecipesSendsTheQuery() async throws {
        let server = StubServer(json: "[]")
        let query = RecipeQuery(text: " miso ", tags: [.spicy, .quick], sortOrder: .mostLoved, authorID: "cook-1", limit: 20)

        _ = try await APIRecipeService(client: server.client).fetchRecipes(query)

        #expect(server.lastPathAndQuery == "/recipes?sort=mostLoved&limit=20&offset=0&q=miso&tags=quick,spicy&authorId=cook-1")
    }

    @Test(arguments: [true, false])
    func likingUsesPostAndUnlikingDelete(isLiked: Bool) async throws {
        let server = StubServer(json: #"{"isLiked":\#(isLiked),"likeCount":3}"#)

        let state = try await APIRecipeService(client: server.client).setLiked(isLiked, recipeID: "r1")

        #expect(state == LikeState(isLiked: isLiked, likeCount: 3))
        #expect(server.lastRequest?.httpMethod == (isLiked ? "POST" : "DELETE"))
        #expect(server.lastPathAndQuery == "/recipes/r1/like")
    }

    @Test func savingReturnsTheNewState() async throws {
        let server = StubServer(json: #"{"isSaved":true}"#)

        let isSaved = try await APIRecipeService(client: server.client).setSaved(true, recipeID: "r1")

        #expect(isSaved)
        #expect(server.lastPathAndQuery == "/recipes/r1/save")
    }

    @Test func postingAReplySendsTheParent() async throws {
        let server = StubServer(json: """
            {"id":"c2","parentId":"c1","author":{"id":"1","name":"Mika","handle":"mika","avatarUrl":null},
             "text":"Thanks!","createdAt":"2026-12-07T20:25:00.000Z","likeCount":0,"isLiked":false,
             "images":[],"mentionedName":"Luna","replies":[]}
            """)

        let comment = try await APICommentService(client: server.client).postComment("Thanks!", on: "r1", replyingTo: "c1")

        #expect(comment.parentID == "c1")
        #expect(server.lastPathAndQuery == "/recipes/r1/comments")
        #expect(server.lastJSONBody?["parentId"] as? String == "c1")
    }

    @Test func followingUsesTheHandle() async throws {
        let server = StubServer(json: #"{"isFollowing":true,"followerCount":5}"#)

        let state = try await APIProfileService(client: server.client).setFollowing(true, handle: "julespark")

        #expect(state == FollowState(isFollowing: true, followerCount: 5))
        #expect(server.lastRequest?.httpMethod == "POST")
        #expect(server.lastPathAndQuery == "/profiles/julespark/follow")
    }

    @Test func updatingTheProfileSendsOnlyChangedFields() async throws {
        let server = StubServer(json: #"{"creator":{"id":"1","name":"Mika","handle":"mika","avatarUrl":null},"isPublic":false}"#)

        _ = try await APIProfileService(client: server.client).updateMine(ProfileUpdate(isPublic: false))

        #expect(server.lastRequest?.httpMethod == "PATCH")
        #expect(server.lastJSONBody?.keys.sorted() == ["isPublic"])
    }

    @Test func deletingTheAccountSendsThePassword() async throws {
        let server = StubServer { _ in .init(statusCode: 204) }

        try await APIProfileService(client: server.client).deleteAccount(password: "password")

        #expect(server.lastRequest?.httpMethod == "DELETE")
        #expect(server.lastPathAndQuery == "/profiles/me")
        #expect(server.lastJSONBody?["password"] as? String == "password")
    }

    @Test func readsUploadLimits() async throws {
        let server = StubServer(json: """
            {"maxRecipeMedia":10,"maxCommentImages":4,"maxImageBytes":10485760,"maxVideoBytes":209715200,
             "imageTypes":["image/jpeg"],"videoTypes":["video/mp4"]}
            """)

        let limits = try await APIConfigService(client: server.client).fetchUploadLimits()

        #expect(limits.maxRecipeMedia == 10)
        #expect(limits.videoTypes == ["video/mp4"])
    }
}
