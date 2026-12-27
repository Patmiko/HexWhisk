//
//  Recipe.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


import Foundation

struct Recipe: Identifiable, Hashable, Decodable {
    let id: String
    let title: String
    let creator: Creator
    /// The cover for cards: the first photo, or the first video's thumbnail. `nil` when there is none.
    let photoURL: URL?
    /// Every photo and video, in the order the cook arranged them.
    let media: [RecipeMedia]
    let cookTimeMinutes: Int
    let difficulty: Difficulty
    let servings: Int
    let tags: [RecipeTag]
    let nutritionPerServing: Nutrition
    let ingredients: [Ingredient]
    let steps: [String]
    var likeCount: Int
    var commentCount: Int
    /// Whether the signed-in viewer liked it; always `false` when signed out.
    var isLiked: Bool
    /// Whether the signed-in viewer saved it; always `false` when signed out.
    var isSaved: Bool
    let createdAt: Date
    let updatedAt: Date

    init(
        id: String,
        title: String,
        creator: Creator,
        photoURL: URL? = nil,
        media: [RecipeMedia] = [],
        cookTimeMinutes: Int,
        difficulty: Difficulty,
        servings: Int,
        tags: [RecipeTag],
        nutritionPerServing: Nutrition,
        ingredients: [Ingredient],
        steps: [String],
        likeCount: Int,
        commentCount: Int,
        isLiked: Bool = false,
        isSaved: Bool = false,
        createdAt: Date,
        updatedAt: Date? = nil
    ) {
        self.id = id
        self.title = title
        self.creator = creator
        self.photoURL = photoURL
        self.media = media
        self.cookTimeMinutes = cookTimeMinutes
        self.difficulty = difficulty
        self.servings = servings
        self.tags = tags
        self.nutritionPerServing = nutritionPerServing
        self.ingredients = ingredients
        self.steps = steps
        self.likeCount = likeCount
        self.commentCount = commentCount
        self.isLiked = isLiked
        self.isSaved = isSaved
        self.createdAt = createdAt
        self.updatedAt = updatedAt ?? createdAt
    }

    private enum CodingKeys: String, CodingKey {
        case id, title, creator
        case photoURL = "photoUrl"
        case media, cookTimeMinutes, difficulty, servings, tags, nutritionPerServing, ingredients, steps
        case likeCount, commentCount, isLiked, isSaved, createdAt, updatedAt
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        id = try container.decode(String.self, forKey: .id)
        title = try container.decode(String.self, forKey: .title)
        creator = try container.decode(Creator.self, forKey: .creator)
        photoURL = decoder.mediaURL(from: try container.decodeIfPresent(String.self, forKey: .photoURL))
        media = try container.decodeIfPresent([RecipeMedia].self, forKey: .media) ?? []
        cookTimeMinutes = try container.decode(Int.self, forKey: .cookTimeMinutes)
        difficulty = try container.decode(Difficulty.self, forKey: .difficulty)
        servings = try container.decode(Int.self, forKey: .servings)
        tags = try container.decode(LossyArray<RecipeTag>.self, forKey: .tags).elements
        nutritionPerServing = try container.decode(Nutrition.self, forKey: .nutritionPerServing)
        ingredients = try container.decode([Ingredient].self, forKey: .ingredients)
        steps = try container.decode([String].self, forKey: .steps)
        likeCount = try container.decode(Int.self, forKey: .likeCount)
        commentCount = try container.decode(Int.self, forKey: .commentCount)
        isLiked = try container.decodeIfPresent(Bool.self, forKey: .isLiked) ?? false
        isSaved = try container.decodeIfPresent(Bool.self, forKey: .isSaved) ?? false
        createdAt = try container.decode(Date.self, forKey: .createdAt)
        updatedAt = try container.decodeIfPresent(Date.self, forKey: .updatedAt) ?? createdAt
    }
}
