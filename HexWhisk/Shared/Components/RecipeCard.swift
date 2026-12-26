//
//  RecipeCard.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

/// A recipe row that opens the recipe and has its own bookmark button.
struct RecipeCard: View {
    let recipe: Recipe

    @Environment(SavedRecipesStore.self) private var savedRecipes
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session
    @Environment(\.recipeService) private var recipeService

    var body: some View {
        NavigationLink(value: recipe) {
            HStack(spacing: 12) {
                RecipePhoto(url: recipe.photoURL, height: 92, width: 104)
                information
            }
            .padding(12)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.clubRaised, in: .rect(cornerRadius: 24))
        }
        .buttonStyle(.plain)
        .overlay(alignment: .bottomTrailing) {
            bookmarkButton
        }
    }

    private var information: some View {
        VStack(alignment: .leading, spacing: 5) {
            Text(recipe.title)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Color.clubInk)
            Text("\(recipe.creator.name) · \(recipe.cookTimeMinutes) min")
                .font(.footnote)
                .foregroundStyle(Color.clubMutedInk)
            if !recipe.nutritionPerServing.isEmpty {
                Text("\(recipe.nutritionPerServing.calories) kcal · \(recipe.nutritionPerServing.proteinGrams)g protein")
                    .font(.footnote)
                    .foregroundStyle(Color.clubInk)
            }
            if let tag = recipe.tags.first {
                Text(tag.title)
                    .font(.caption)
                    .foregroundStyle(Color.clubMutedInk)
            }
        }
        .multilineTextAlignment(.leading)
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private var bookmarkButton: some View {
        let isSaved = savedRecipes.isSaved(recipe)
        return Button(isSaved ? "Remove from saved" : "Save recipe", systemImage: isSaved ? "bookmark.fill" : "bookmark") {
            router.requireLogin(session) {
                Task { await savedRecipes.setSaved(!isSaved, recipe, using: recipeService) }
            }
        }
        .labelStyle(.iconOnly)
        .padding(20)
        .contentShape(.rect)
    }
}

#Preview {
    NavigationStack {
        RecipeCard(recipe: SampleData.misoNoodles)
            .padding()
            .background(Color.clubBackground)
    }
    .environment(SavedRecipesStore())
    .environment(AppRouter())
    .environment(SessionStore.preview())
}
