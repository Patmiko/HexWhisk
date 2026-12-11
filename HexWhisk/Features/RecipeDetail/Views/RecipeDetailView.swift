//
//  RecipeDetailView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct RecipeDetailView: View {
    @Environment(SavedRecipesStore.self) private var savedRecipes
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session
    @Environment(\.recipeService) private var recipeService
    @State private var viewModel: RecipeDetailViewModel
    @State private var isShowingComments = false
    /// A comment author tapped in the comments sheet; the sheet closes and their profile opens here.
    @State private var openedCreator: Creator?

    init(recipe: Recipe) {
        // The Settings values are only the starting choice; the controls below can override them per recipe.
        _viewModel = State(
            initialValue: RecipeDetailViewModel(
                recipe: recipe,
                measurementSystem: UserDefaults.standard.measurementSystem,
                servings: UserDefaults.standard.defaultServings
            )
        )
    }

    private var recipe: Recipe { viewModel.recipe }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 8) {
                RecipeGalleryView(media: recipe.media, coverURL: recipe.photoURL)

                Text(recipe.title)
                    .font(.title.bold())
                    .foregroundStyle(Color.clubInk)

                creatorRow
                servingsRow
                nutrition

                ingredientsHeader
                Text(viewModel.ingredientsText)
                    .font(.footnote)
                    .foregroundStyle(Color.clubInk)
                    .contentTransition(.numericText())
                    .animation(.default, value: viewModel.servings)
                    .animation(.default, value: viewModel.measurementSystem)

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
        .task {
            await viewModel.load(using: recipeService)
        }
        .sheet(isPresented: $isShowingComments) {
            // Reload so the toolbar shows the new comment count.
            Task { await viewModel.load(using: recipeService) }
        } content: {
            CommentsView(recipe: recipe) {
                // The prompt can't show over this sheet, so close it and reopen the comments after login.
                isShowingComments = false
                router.requireLogin(session) {
                    isShowingComments = true
                }
            } onOpenProfile: { creator in
                isShowingComments = false
                openedCreator = creator
            }
        }
        .navigationDestination(item: $openedCreator) { creator in
            CreatorProfileView(creator: creator)
        }
    }

    private var creatorRow: some View {
        HStack(spacing: 8) {
            NavigationLink(value: recipe.creator) {
                HStack(spacing: 8) {
                    CreatorAvatar(creator: recipe.creator, size: 26)
                    Text("\(recipe.creator.name) · \(recipe.cookTimeMinutes) min · \(recipe.difficulty.title)")
                        .font(.footnote)
                        .foregroundStyle(Color.clubInk)
                }
            }
            .buttonStyle(.plain)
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

    private var ingredientsHeader: some View {
        HStack(alignment: .firstTextBaseline) {
            sectionTitle("What goes in")
            Spacer()
            Picker("Units", selection: $viewModel.measurementSystem) {
                ForEach(MeasurementSystem.allCases, id: \.self) { system in
                    Text(system.title)
                }
            }
            .pickerStyle(.segmented)
            .fixedSize()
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
            router.requireLogin(session) {
                Task { await viewModel.toggleLike(using: recipeService) }
            }
        } label: {
            Label("\(recipe.likeCount)", systemImage: recipe.isLiked ? "heart.fill" : "heart")
        }
        .accessibilityLabel(recipe.isLiked ? "Unlike, \(recipe.likeCount) likes" : "Like, \(recipe.likeCount) likes")

        Button {
            isShowingComments = true
        } label: {
            Label("\(recipe.commentCount)", systemImage: "bubble.left")
        }
        .accessibilityLabel("Comments, \(recipe.commentCount)")

        Spacer()

        let isSaved = savedRecipes.isSaved(recipe)
        Button {
            router.requireLogin(session) {
                Task { await savedRecipes.setSaved(!isSaved, recipe, using: recipeService) }
            }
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
    .environment(AppRouter())
    .environment(SessionStore.preview())
}
