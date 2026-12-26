//
//  FeaturedRecipeCard.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct FeaturedRecipeCard: View {
    let recipe: Recipe

    var body: some View {
        NavigationLink(value: recipe) {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("TONIGHT’S OBSESSION")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color.clubLilac)
                    Spacer()
                    Text("✦ ✧")
                        .font(.subheadline)
                        .foregroundStyle(.tint)
                        .accessibilityHidden(true)
                }

                RecipePhoto(url: recipe.photoURL, height: 120)

                VStack(alignment: .leading, spacing: 4) {
                    Text(recipe.title)
                        .font(.title2.bold())
                        .foregroundStyle(.white)
                    Text(details)
                        .font(.footnote)
                        .foregroundStyle(Color.clubLilac)
                }

                HStack {
                    Text("♥ \(recipe.likeCount)   ·   ^[\(recipe.commentCount) comment](inflect: true)")
                        .font(.footnote)
                        .foregroundStyle(Color(red: 0xFA / 255, green: 0xDE / 255, blue: 0xEC / 255))
                    Spacer()
                    Label("Cook this", systemImage: "arrow.right")
                        .font(.subheadline)
                        .foregroundStyle(.tint)
                }
            }
            .multilineTextAlignment(.leading)
            .padding(12)
            .background(Color.clubNight, in: .rect(cornerRadius: 26))
        }
        .buttonStyle(.plain)
    }

    /// Leaves out the calories when the recipe has no nutrition, instead of showing "0 kcal".
    private var details: String {
        let base = "\(recipe.creator.name) · \(recipe.cookTimeMinutes) min"
        let nutrition = recipe.nutritionPerServing
        return nutrition.isEmpty ? base : "\(base) · \(nutrition.calories) kcal"
    }
}

#Preview {
    NavigationStack {
        FeaturedRecipeCard(recipe: SampleData.misoNoodles)
            .padding()
    }
}
