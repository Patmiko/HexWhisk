//
//  RecipeDetailView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct RecipeDetailView: View {
    @Environment(SavedRecipesStore.self) private var savedRecipes
    @State private var viewModel: RecipeDetailViewModel
    @State private var isShowingComments = false

    init(recipe: Recipe) {
        _viewModel = State(initialValue: RecipeDetailViewModel(recipe: recipe))
    }

    private var recipe: Recipe { viewModel.recipe }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 8) {
                RecipePhoto(name: recipe.photoName, height: 228)

                Text(recipe.title)
                    .font(.title.bold())
                    .foregroundStyle(Color.clubInk)

                creatorRow
                servingsRow
                nutrition

                sectionTitle("What goes in")
                Text(viewModel.ingredientsText)
                    .font(.footnote)
                    .foregroundStyle(Color.clubInk)
                    .contentTransition(.numericText())
                    .animation(.default, value: viewModel.servings)

                sectionTitle("Make a little magic")
                VStack(alignment: .leading, spacing: 8) {
                    ForEach(recipe.steps.indices, id: \.self) { index in
                        step(number: index + 1, text: recipe.steps[index])
                    }
                }
            }
            .padding(.horizontal, 20)
            .padding(.bottom, 24)
        }
        .background(Color.clubBackground.ignoresSafeArea())
        .navigationBarTitleDisplayMode(.inline)
        .toolbar(.hidden, for: .tabBar)
        .toolbar {
            ToolbarItemGroup(placement: .bottomBar) {
                socialActions
            }
        }
        .sheet(isPresented: $isShowingComments) {
            CommentsView(recipe: recipe)
        }
    }

    private var creatorRow: some View {
        HStack(spacing: 8) {
            CreatorAvatar(creator: recipe.creator, size: 26)
            Text("\(recipe.creator.name) · \(recipe.cookTimeMinutes) min · \(recipe.difficulty.title)")
                .font(.footnote)
                .foregroundStyle(Color.clubInk)
            Spacer()
            if let tag = recipe.tags.first {
                Text(tag.title)
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(.tint)
            }
        }
    }

    private var servingsRow: some View {
        HStack {
            Text("^[\(viewModel.servings) serving](inflect: true) · per-serving nutrition")
                .font(.subheadline)
                .foregroundStyle(Color.clubInk)
            Spacer()
            Stepper("Servings", value: $viewModel.servings, in: 1...12)
                .labelsHidden()
        }
    }

    private var nutrition: some View {
        let values = recipe.nutritionPerServing
        return HStack(spacing: 6) {
            metric(value: "\(values.calories)", label: "kcal")
            metric(value: "\(values.proteinGrams)g", label: "Protein")
            metric(value: "\(values.carbsGrams)g", label: "Carbs")
            metric(value: "\(values.fatGrams)g", label: "Fat")
        }
        .padding(12)
        .background(Color.clubLavender, in: .rect(cornerRadius: 20))
    }

    private func metric(value: String, label: String) -> some View {
        VStack(spacing: 3) {
            Text(value)
                .font(.title3.weight(.semibold))
                .foregroundStyle(Color.clubInk)
            Text(label)
                .font(.caption)
                .foregroundStyle(Color.clubMutedInk)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }

    private func sectionTitle(_ title: String) -> some View {
        Text(title)
            .font(.title2.bold())
            .foregroundStyle(Color.clubInk)
            .padding(.top, 6)
    }

    private func step(number: Int, text: String) -> some View {
        HStack(alignment: .top, spacing: 9) {
            Text("\(number)")
                .font(.caption.weight(.semibold))
                .foregroundStyle(Color.clubBackground)
                .frame(width: 24, height: 24)
                .background(Color.clubInk, in: .circle)
            Text(text)
                .font(.footnote)
                .foregroundStyle(Color.clubInk)
        }
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder
    private var socialActions: some View {
        Button {
            viewModel.toggleLike()
        } label: {
            Label("\(viewModel.likeCount)", systemImage: viewModel.isLiked ? "heart.fill" : "heart")
        }
        .accessibilityLabel(viewModel.isLiked ? "Unlike, \(viewModel.likeCount) likes" : "Like, \(viewModel.likeCount) likes")

        Button {
            isShowingComments = true
        } label: {
            Label("\(recipe.commentCount)", systemImage: "bubble.left")
        }
        .accessibilityLabel("Comments, \(recipe.commentCount)")

        Spacer()

        let isSaved = savedRecipes.isSaved(recipe)
        Button {
            savedRecipes.toggle(recipe)
        } label: {
            Label(isSaved ? "Saved" : "Save", systemImage: isSaved ? "bookmark.fill" : "bookmark")
        }
    }
}

#Preview {
    NavigationStack {
        RecipeDetailView(recipe: SampleData.misoNoodles)
    }
    .environment(SavedRecipesStore())
}
