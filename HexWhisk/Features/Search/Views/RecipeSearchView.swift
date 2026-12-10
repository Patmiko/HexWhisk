//
//  RecipeSearchView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct RecipeSearchView: View {
    @Environment(\.recipeService) private var recipeService
    @State private var viewModel: RecipeSearchViewModel

    init(route: RecipeSearchRoute) {
        _viewModel = State(initialValue: RecipeSearchViewModel(route: route))
    }

    var body: some View {
        LoadStateView(state: viewModel.state) {
            await viewModel.load(using: recipeService)
        } content: { recipes in
            results(for: recipes)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.clubBackground.ignoresSafeArea())
        .navigationTitle("Find your craving")
        .navigationBarTitleDisplayMode(.inline)
        .task {
            await viewModel.load(using: recipeService)
        }
    }

    private func results(for recipes: [Recipe]) -> some View {
        let results = viewModel.results(in: recipes)
        return ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(viewModel.heading)
                    .font(.largeTitle.bold())
                    .foregroundStyle(Color.clubInk)

                ClubSearchField(placeholder: "Search recipes", text: $viewModel.query)

                filters

                HStack {
                    Text("^[\(results.count) recipe](inflect: true) found")
                        .foregroundStyle(Color.clubMutedInk)
                    Spacer()
                    sortMenu
                }
                .font(.subheadline)

                if results.isEmpty {
                    ContentUnavailableView(
                        "No recipes found",
                        systemImage: "fork.knife",
                        description: Text("Try fewer tags or a different word.")
                    )
                } else {
                    ForEach(results) { recipe in
                        RecipeCard(recipe: recipe)
                    }
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 10)
            .padding(.bottom, 24)
        }
        .scrollDismissesKeyboard(.interactively)
    }

    private var filters: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Filter by tags")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Color.clubInk)
                Spacer()
                Button("Clear all") {
                    viewModel.selectedTags.removeAll()
                }
                .disabled(viewModel.selectedTags.isEmpty)
            }

            FlowLayout {
                ForEach(viewModel.orderedTags, id: \.self) { tag in
                    TagChip(title: tag.title, isSelected: viewModel.selectedTags.contains(tag)) {
                        viewModel.toggle(tag)
                    }
                }
            }
            .animation(.smooth(duration: 0.2), value: viewModel.selectedTags)
        }
    }

    private var sortMenu: some View {
        Menu {
            Picker("Sort by", selection: $viewModel.sortOrder) {
                ForEach(RecipeSortOrder.allCases, id: \.self) { order in
                    Text(order.title)
                }
            }
        } label: {
            Label(viewModel.sortOrder.title, systemImage: "chevron.down")
        }
    }
}

#Preview {
    NavigationStack {
        RecipeSearchView(route: RecipeSearchRoute(query: "noodles", tag: .vegetarian))
    }
    .environment(SavedRecipesStore())
    .environment(AppRouter())
    .environment(SessionStore.preview())
}
