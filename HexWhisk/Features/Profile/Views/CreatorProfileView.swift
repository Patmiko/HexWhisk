//
//  CreatorProfileView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import SwiftUI

/// Another cook's profile, opened from a recipe or a comment.
struct CreatorProfileView: View {
    @Environment(\.recipeService) private var recipeService
    @Environment(\.profileService) private var profileService
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session
    @State private var viewModel: CreatorProfileViewModel

    init(creator: Creator) {
        _viewModel = State(initialValue: CreatorProfileViewModel(creator: creator))
    }

    var body: some View {
        LoadStateView(state: viewModel.state) {
            await viewModel.load(profiles: profileService, recipes: recipeService)
        } content: { content in
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    switch content {
                    case .visible(let profile, let recipes):
                        ProfileHeaderCard(profile: profile) {
                            followButton(for: profile)
                        }
                        recipeList(recipes)
                    case .hidden(let profile):
                        ProfileHeaderCard(profile: profile) {
                            EmptyView()
                        }
                        ContentUnavailableView(
                            "This profile is private",
                            systemImage: "lock.fill",
                            description: Text("Their recipes still show up in Discover.")
                        )
                    }
                }
                .padding(.horizontal, 20)
                .padding(.top, 8)
                .padding(.bottom, 24)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.clubBackground.ignoresSafeArea())
        .navigationTitle("@\(viewModel.creator.handle)")
        .navigationBarTitleDisplayMode(.inline)
        // Reloads after login or logout, so Follow shows whether you follow this cook.
        .task(id: session.generation) {
            await viewModel.load(profiles: profileService, recipes: recipeService)
        }
    }

    /// Hidden on your own profile: you can't follow yourself.
    @ViewBuilder
    private func followButton(for profile: CreatorProfile) -> some View {
        if profile.creator.id != session.profile?.creator.id {
            let isFollowing = profile.isFollowing ?? false
            Button(isFollowing ? "Following" : "Follow") {
                router.requireLogin(session) {
                    Task { await viewModel.setFollowing(!isFollowing, profiles: profileService, recipes: recipeService) }
                }
            }
            .buttonStyle(.borderedProminent)
            .tint(isFollowing ? Color.clubInk.opacity(0.6) : .accentColor)
        }
    }

    @ViewBuilder
    private func recipeList(_ recipes: [Recipe]) -> some View {
        if recipes.isEmpty {
            ContentUnavailableView(
                "No recipes yet",
                systemImage: "fork.knife",
                description: Text("This cook hasn’t shared anything so far.")
            )
        } else {
            ForEach(recipes) { recipe in
                RecipeCard(recipe: recipe)
            }
        }
    }
}

#Preview {
    NavigationStack {
        CreatorProfileView(creator: SampleData.jules)
    }
    .environment(AppRouter())
    .environment(SavedRecipesStore())
    .environment(SessionStore.preview())
}
