//
//  DiscoverView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct DiscoverView: View {
    @Environment(\.recipeService) private var recipeService
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session
    @State private var viewModel = DiscoverViewModel()
    @State private var searchRoute: RecipeSearchRoute?

    var body: some View {
        BaseScreenView(title: AppTab.discover.navigationTitle) {
            LoadStateView(state: viewModel.state) {
                await viewModel.load(using: recipeService)
            } content: { recipes in
                feed(for: recipes)
            }
            .task(id: session.recipesVersion) {
                // Runs on every return to the feed, so counts changed elsewhere show up,
                // and again after a share: the share sheet covers the feed without making it disappear.
                await viewModel.load(using: recipeService)
            }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Share a recipe", systemImage: "plus") {
                        router.requireLogin(session) {
                            router.presentedSheet = .shareRecipe
                        }
                    }
                }
            }
            .navigationDestination(item: $searchRoute) { route in
                RecipeSearchView(route: route)
            }
        }
    }

    private func feed(for recipes: [Recipe]) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                welcome

                ClubSearchField(placeholder: "Search recipes", text: $viewModel.searchText) {
                    searchRoute = RecipeSearchRoute(query: viewModel.searchText)
                }

                FlowLayout {
                    ForEach([RecipeTag.quick, .vegetarian, .sweet, .spicy], id: \.self) { tag in
                        TagChip(title: tag.title, isSelected: false) {
                            searchRoute = RecipeSearchRoute(tag: tag)
                        }
                    }
                }
                .padding(.vertical, 6)

                if let featured = viewModel.featuredRecipe(in: recipes) {
                    FeaturedRecipeCard(recipe: featured)
                }

                HStack {
                    Text("Fresh from the coven")
                        .font(.title2.bold())
                        .foregroundStyle(Color.clubInk)
                    Spacer()
                    Button("See all") {
                        searchRoute = RecipeSearchRoute()
                    }
                }
                .padding(.top, 8)

                ForEach(viewModel.freshRecipes(in: recipes)) { recipe in
                    RecipeCard(recipe: recipe)
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 6)
            .padding(.bottom, 24)
        }
        .refreshable {
            await viewModel.load(using: recipeService)
        }
    }

    private var welcome: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 4) {
                Text("Good food. Bad mood.")
                    .font(.largeTitle.bold())
                    .foregroundStyle(Color.clubInk)
                Text("A little chaos. A lot of flavor.")
                    .font(.subheadline)
                    .foregroundStyle(Color.clubMutedInk)
            }
            Spacer(minLength: 0)
            KamiSilhouette(size: 62)
        }
    }
}

#Preview {
    DiscoverView()
        .environment(AppRouter())
        .environment(SavedRecipesStore())
        .environment(SessionStore.preview())
}
