//
//  SavedView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct SavedView: View {
    @Environment(\.recipeService) private var recipeService
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session
    @Environment(SavedRecipesStore.self) private var savedRecipesStore
    @State private var viewModel = SavedViewModel()

    var body: some View {
        BaseScreenView(title: AppTab.saved.navigationTitle) {
            if session.isLoggedIn {
                LoadStateView(state: viewModel.state) {
                    await viewModel.load(using: recipeService, savedRecipes: savedRecipesStore)
                } content: { recipes in
                    // Filtered by the store, so un-saving here removes the card right away.
                    content(saved: viewModel.savedRecipes(in: recipes, savedIDs: savedRecipesStore.savedRecipeIDs))
                }
                .task {
                    await viewModel.load(using: recipeService, savedRecipes: savedRecipesStore)
                }
            } else {
                LoginRequiredView(
                    title: "Your spellbook is locked",
                    systemImage: "bookmark",
                    message: "Log in to keep the recipes you love in one place."
                )
            }
        }
    }

    @ViewBuilder
    private func content(saved: [Recipe]) -> some View {
        if saved.isEmpty {
            ContentUnavailableView {
                Label("Nothing saved yet", systemImage: "bookmark")
            } description: {
                Text("Tap the bookmark on any recipe to keep it here.")
            } actions: {
                Button("Browse Discover") {
                    router.selectedTab = .discover
                }
            }
        } else {
            list(saved: saved)
        }
    }

    private func list(saved: [Recipe]) -> some View {
        let visible = viewModel.visibleRecipes(in: saved)
        return ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 10) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Saved recipes")
                            .font(.largeTitle.bold())
                            .foregroundStyle(Color.clubInk)
                        Text("^[\(saved.count) craving](inflect: true), safely tucked away.")
                            .font(.subheadline)
                            .foregroundStyle(Color.clubMutedInk)
                    }
                    Spacer(minLength: 0)
                    KamiSilhouette(size: 54)
                }

                ClubSearchField(placeholder: "Search your saved recipes", text: $viewModel.query)

                FlowLayout {
                    ForEach(viewModel.availableTags(in: saved), id: \.self) { tag in
                        TagChip(title: tag.title, isSelected: viewModel.selectedTag == tag) {
                            viewModel.toggle(tag)
                        }
                    }
                }

                if visible.isEmpty {
                    ContentUnavailableView.search(text: viewModel.query)
                } else {
                    ForEach(visible) { recipe in
                        RecipeCard(recipe: recipe)
                    }
                }

                Text("Your next favorite is waiting in Discover. ✦")
                    .font(.footnote)
                    .foregroundStyle(Color.clubMutedInk)
                    .frame(maxWidth: .infinity)
            }
            .padding(.horizontal, 20)
            .padding(.top, 10)
            .padding(.bottom, 24)
            .animation(.smooth(duration: 0.25), value: visible)
        }
        .scrollDismissesKeyboard(.interactively)
        .refreshable {
            await viewModel.load(using: recipeService, savedRecipes: savedRecipesStore)
        }
    }
}

#Preview {
    SavedView()
        .environment(AppRouter())
        .environment(SavedRecipesStore())
        .environment(SessionStore.preview())
}
