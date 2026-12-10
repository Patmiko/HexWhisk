//
//  SampleData.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

enum SampleData {
    static let mika = Creator(id: "mika", name: "Mika Moon", handle: "mikamoon", avatarURL: .sampleAsset("AvatarMikaMoon"))
    static let jules = Creator(id: "jules", name: "Jules Park", handle: "julespark", avatarURL: .sampleAsset("AvatarJulesPark"))
    static let luna = Creator(id: "luna", name: "Luna Chen", handle: "lunachen", avatarURL: .sampleAsset("AvatarLunaChen"))

    static let mikaProfile = CreatorProfile(
        creator: mika,
        isPublic: true,
        email: "mika.moon@email.com",
        location: "Tokyo, JP",
        bio: "Soft heart. Spicy recipes. ✦\nTurning midnight cravings into little rituals.",
        recipeCount: 12,
        followerCount: 1_200,
        followingCount: 86
    )

    static let misoNoodles = Recipe(
        id: "midnight-miso-noodles",
        title: "Midnight miso noodles",
        creator: mika,
        photoURL: .sampleAsset("RecipeMisoNoodles"),
        cookTimeMinutes: 20,
        difficulty: .easy,
        servings: 2,
        tags: [.vegetarian, .quick, .dinner],
        nutritionPerServing: Nutrition(calories: 480, proteinGrams: 24, carbsGrams: 60, fatGrams: 16),
        ingredients: [
            Ingredient(amount: 400, unit: .grams, name: "cooked udon"),
            Ingredient(amount: 240, unit: .grams, name: "firm tofu"),
            Ingredient(amount: 2, unit: .tablespoons, name: "white miso"),
            Ingredient(amount: 1, unit: .tablespoons, name: "tahini"),
            Ingredient(amount: 1, unit: .tablespoons, name: "chili crisp"),
            Ingredient(amount: 2, unit: .pieces, name: "spring onions"),
            Ingredient(amount: 1, unit: .teaspoons, name: "sesame seeds"),
            Ingredient(amount: 60, unit: .milliliters, name: "noodle water"),
        ],
        steps: [
            "Crisp the tofu. Pat dry and cube. Pan-fry in chili crisp for 6–8 min until golden.",
            "Stir up the sauce. Whisk miso, tahini and noodle water. Boil udon for 2 min; drain.",
            "Toss & top. Toss noodles in sauce. Add tofu, sliced spring onions and sesame. Serve hot.",
        ],
        likeCount: 128,
        commentCount: 12,
        createdAt: .now.addingTimeInterval(-3 * 3600)
    )

    static let strawberryToast = Recipe(
        id: "strawberry-moon-toast",
        title: "Strawberry moon toast",
        creator: mika,
        photoURL: .sampleAsset("RecipeStrawberryToast"),
        cookTimeMinutes: 10,
        difficulty: .easy,
        servings: 1,
        tags: [.sweet, .quick, .vegetarian],
        nutritionPerServing: Nutrition(calories: 320, proteinGrams: 12, carbsGrams: 42, fatGrams: 11),
        ingredients: [
            Ingredient(amount: 2, unit: .pieces, name: "slices of sourdough"),
            Ingredient(amount: 80, unit: .grams, name: "ricotta"),
            Ingredient(amount: 6, unit: .pieces, name: "strawberries"),
            Ingredient(amount: 1, unit: .teaspoons, name: "honey"),
        ],
        steps: [
            "Toast the bread until crisp at the edges.",
            "Spread ricotta and top with sliced strawberries.",
            "Drizzle with honey and serve right away.",
        ],
        likeCount: 96,
        commentCount: 4,
        createdAt: .now.addingTimeInterval(-26 * 3600)
    )

    static let chiliCrispBowl = Recipe(
        id: "chili-crisp-rice-bowl",
        title: "Chili-crisp rice bowl",
        creator: jules,
        photoURL: .sampleAsset("RecipeChiliCrispBowl"),
        cookTimeMinutes: 25,
        difficulty: .medium,
        servings: 2,
        tags: [.spicy, .dinner, .highProtein],
        nutritionPerServing: Nutrition(calories: 520, proteinGrams: 26, carbsGrams: 64, fatGrams: 18),
        ingredients: [
            Ingredient(amount: 300, unit: .grams, name: "cooked rice"),
            Ingredient(amount: 200, unit: .grams, name: "edamame"),
            Ingredient(amount: 2, unit: .pieces, name: "eggs"),
            Ingredient(amount: 2, unit: .tablespoons, name: "chili crisp"),
        ],
        steps: [
            "Warm the rice and edamame.",
            "Fry the eggs until the edges crisp.",
            "Top the rice with eggs and chili crisp.",
        ],
        likeCount: 74,
        commentCount: 6,
        createdAt: .now.addingTimeInterval(-50 * 3600)
    )

    static let koreanNoodles = Recipe(
        id: "korean-style-noodles",
        title: "Korean-style noodles",
        creator: jules,
        photoURL: .sampleAsset("RecipeKoreanNoodles"),
        cookTimeMinutes: 15,
        difficulty: .easy,
        servings: 2,
        tags: [.vegetarian, .quick, .spicy],
        nutritionPerServing: Nutrition(calories: 467, proteinGrams: 21, carbsGrams: 66, fatGrams: 12),
        ingredients: [
            Ingredient(amount: 200, unit: .grams, name: "wheat noodles"),
            Ingredient(amount: 2, unit: .tablespoons, name: "gochujang"),
            Ingredient(amount: 1, unit: .pieces, name: "cucumber"),
        ],
        steps: [
            "Cook the noodles and rinse under cold water.",
            "Toss with gochujang sauce.",
            "Top with sliced cucumber.",
        ],
        likeCount: 142,
        commentCount: 9,
        createdAt: .now.addingTimeInterval(-6 * 3600)
    )

    static let blackSesameNoodles = Recipe(
        id: "black-sesame-noodles",
        title: "Black sesame noodles",
        creator: jules,
        photoURL: .sampleAsset("RecipeBlackSesameNoodles"),
        cookTimeMinutes: 15,
        difficulty: .easy,
        servings: 2,
        tags: [.vegetarian, .quick, .highProtein],
        nutritionPerServing: Nutrition(calories: 460, proteinGrams: 20, carbsGrams: 58, fatGrams: 17),
        ingredients: [
            Ingredient(amount: 200, unit: .grams, name: "soba noodles"),
            Ingredient(amount: 2, unit: .tablespoons, name: "black sesame paste"),
            Ingredient(amount: 150, unit: .grams, name: "tofu"),
        ],
        steps: [
            "Cook the soba and rinse.",
            "Whisk sesame paste with a splash of noodle water.",
            "Toss everything together and top with tofu.",
        ],
        likeCount: 61,
        commentCount: 3,
        createdAt: .now.addingTimeInterval(-12 * 3600)
    )

    static let recipes = [misoNoodles, strawberryToast, chiliCrispBowl, koreanNoodles, blackSesameNoodles]

    static let savedRecipeIDs: Set<Recipe.ID> = [misoNoodles.id, strawberryToast.id, chiliCrispBowl.id]

    static let misoComments = [
        RecipeComment(
            id: "comment-luna",
            author: luna,
            text: "Great food!!! <3",
            createdAt: .now.addingTimeInterval(-2 * 3600),
            likeCount: 6,
            isLiked: true,
            mentionedName: nil,
            replies: [
                RecipeComment(
                    id: "reply-mika",
                    author: mika,
                    text: "Thank you! Glad it hit the spot ✦",
                    createdAt: .now.addingTimeInterval(-60),
                    likeCount: 0,
                    isLiked: false,
                            mentionedName: "Luna Chen",
                    replies: []
                )
            ]
        ),
        RecipeComment(
            id: "comment-jules",
            author: jules,
            text: "Added extra chili crisp. Zero regrets. Here’s my bowl!",
            createdAt: .now.addingTimeInterval(-3600),
            likeCount: 9,
            isLiked: true,
            images: commentImages("CommentPhotoChiliBowl"),
            mentionedName: nil,
            replies: []
        ),
    ]

    /// One sample comment image, or none if the asset URL can't be built.
    private static func commentImages(_ assetName: String) -> [CommentImage] {
        guard let url = URL.sampleAsset(assetName) else { return [] }
        return [CommentImage(id: "image-\(assetName)", url: url)]
    }

    static let activity = [
        ProfileActivity(id: "activity-1", message: "Jules saved Midnight miso noodles.", createdAt: .now.addingTimeInterval(-2 * 3600), recipeID: "midnight-miso-noodles"),
        ProfileActivity(id: "activity-2", message: "Luna commented on Midnight miso noodles.", createdAt: .now.addingTimeInterval(-3 * 3600), recipeID: "midnight-miso-noodles"),
        ProfileActivity(id: "activity-3", message: "12 people loved Strawberry moon toast.", createdAt: .now.addingTimeInterval(-28 * 3600), recipeID: "strawberry-moon-toast"),
    ]
}
