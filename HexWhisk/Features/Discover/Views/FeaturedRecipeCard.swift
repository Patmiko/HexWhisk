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

                RecipePhoto(name: recipe.photoName, height: 120)

                VStack(alignment: .leading, spacing: 4) {
                    Text(recipe.title)
                        .font(.title2.bold())
                        .foregroundStyle(.white)
                    Text("\(recipe.creator.name) · \(recipe.cookTimeMinutes) min · \(recipe.nutritionPerServing.calories) kcal")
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
}

#Preview {
    NavigationStack {
        FeaturedRecipeCard(recipe: SampleData.misoNoodles)
            .padding()
    }
}
