//
//  ModelDecodingTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

/// Decodes saved copies of real backend responses, so a change on either side that breaks
/// the contract fails here first.
@MainActor
struct ModelDecodingTests {
    @Test func decodesRecipes() throws {
        let recipes: [Recipe] = try Fixture.decode("recipes")

        let recipe = try #require(recipes.first)
        #expect(recipe.title == "Midnight miso noodles")
        #expect(recipe.creator.handle == "mikamoon")
        #expect(recipe.photoURL == nil)
        #expect(recipe.tags == [.vegetarian, .quick, .dinner])
        #expect(recipe.ingredients.first == Ingredient(amount: 400, unit: .grams, name: "cooked udon"))
        #expect(recipe.ingredients.contains(Ingredient(amount: 2, unit: .pieces, name: "spring onions")))
        #expect(recipes.contains { $0.isLiked })
    }

    @Test func decodesCommentsWithReplies() throws {
        let comments: [RecipeComment] = try Fixture.decode("comments")

        let comment = try #require(comments.first)
        #expect(comment.parentID == nil)
        let reply = try #require(comment.replies.first)
        #expect(reply.parentID == comment.id)
    }

    @Test func decodesYourOwnProfile() throws {
        let profile: CreatorProfile = try Fixture.decode("profile-me")

        #expect(profile.creator.name == "Mika Moon")
        #expect(profile.email == "mika@hexwhisk.app")
        #expect(profile.isPublic)
        #expect(profile.isFollowing == nil)
        #expect(profile.recipeCount == 2)
    }

    @Test func decodesSomeoneElsesProfile() throws {
        let profile: CreatorProfile = try Fixture.decode("profile-public")

        #expect(profile.email == nil)
        #expect(profile.isFollowing == false)
        #expect(!profile.isHidden)
    }

    @Test func decodesAPrivateProfileWithOnlyTheCreator() throws {
        let profile: CreatorProfile = try Fixture.decode(json: """
            {"creator":{"id":"1","name":"Jules","handle":"jules","avatarUrl":null},"isPublic":false}
            """)

        #expect(profile.isHidden)
        #expect(profile.bio == nil)
        #expect(profile.followerCount == nil)
    }

    @Test func decodesActivity() throws {
        let activity: [ProfileActivity] = try Fixture.decode("activity")

        #expect(!activity.isEmpty)
        #expect(activity.allSatisfy { !$0.message.isEmpty })
    }

    @Test func resolvesMediaPathsAgainstTheServer() throws {
        let recipe: Recipe = try Fixture.decode(json: """
            {"id":"r","title":"Toast","creator":{"id":"1","name":"Mika","handle":"mika","avatarUrl":"/media/avatars/a.jpg"},
             "photoUrl":"/media/recipes/p.jpg",
             "media":[{"id":"m1","type":"image","url":"/media/recipes/p.jpg","thumbnailUrl":null},
                      {"id":"m2","type":"video","url":"/media/recipes/v.mp4","thumbnailUrl":"/media/recipes/v.jpg"}],
             "cookTimeMinutes":5,"difficulty":"easy","servings":1,"tags":["sweet","brunch-someday"],
             "nutritionPerServing":{"calories":1,"proteinGrams":1,"carbsGrams":1,"fatGrams":1},
             "ingredients":[{"amount":null,"unit":"pinch","name":"salt"}],"steps":[],
             "likeCount":0,"commentCount":0,"isLiked":false,"isSaved":true,
             "createdAt":"2026-12-07T20:25:00.000Z","updatedAt":"2026-12-07T20:25:00Z"}
            """)

        #expect(recipe.creator.avatarURL?.absoluteString == "http://localhost:3000/media/avatars/a.jpg")
        #expect(recipe.photoURL?.absoluteString == "http://localhost:3000/media/recipes/p.jpg")
        #expect(recipe.media.map(\.kind) == [.image, .video])
        #expect(recipe.media.last?.thumbnailURL?.absoluteString == "http://localhost:3000/media/recipes/v.jpg")
        // An unknown tag is skipped instead of failing the whole recipe.
        #expect(recipe.tags == [.sweet])
        #expect(recipe.ingredients == [Ingredient(amount: nil, unit: .other("pinch"), name: "salt")])
        #expect(recipe.isSaved)
    }

    @Test func encodesPiecesAsANullUnit() throws {
        let data = try JSONEncoder().encode([
            Ingredient(amount: 2, unit: .pieces, name: "eggs"),
            Ingredient(amount: 1, unit: .tablespoons, name: "miso"),
        ])
        let json = try #require(JSONSerialization.jsonObject(with: data) as? [[String: Any]])

        #expect(json[0]["unit"] is NSNull)
        #expect(json[1]["unit"] as? String == "tbsp")
    }

    /// These lists mirror the backend's Prisma enums and its `sort` query values.
    @Test func enumValuesMatchTheAPI() {
        #expect(RecipeSortOrder.allCases.map(\.rawValue) == ["mostLoved", "quickest", "newest"])
        #expect(RecipeTag.allCases.map(\.rawValue) == ["quick", "vegetarian", "sweet", "spicy", "highProtein", "dinner"])
        #expect(Difficulty.allCases.map(\.rawValue) == ["easy", "medium", "hard"])
    }
}
