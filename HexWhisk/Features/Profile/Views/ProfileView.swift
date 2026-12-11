//
//  ProfileView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct ProfileView: View {
    @Environment(\.recipeService) private var recipeService
    @Environment(\.profileService) private var profileService
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session
    @State private var viewModel = ProfileViewModel()

    var body: some View {
        BaseScreenView(title: AppTab.profile.navigationTitle) {
            if session.isLoggedIn {
                LoadStateView(state: viewModel.state) {
                    await viewModel.load(profiles: profileService, recipes: recipeService)
                } content: { content in
                    profile(content)
                }
                // An array, because `.task(id:)` needs one Equatable value and tuples aren't Equatable.
                .task(id: [session.generation, session.recipesVersion]) {
                    await viewModel.loadIfNeeded(
                        for: session.generation,
                        recipesVersion: session.recipesVersion,
                        profiles: profileService,
                        recipes: recipeService
                    )
                }
            } else {
                LoginRequiredView(
                    title: "Your kitchen awaits",
                    systemImage: "person.crop.circle",
                    message: "Log in to see your recipes, followers and activity."
                )
            }
        }
    }

    private func profile(_ content: ProfileContent) -> some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                ProfileHeaderCard(profile: content.profile) {
                    Button("Edit") {
                        router.presentedSheet = .settings
                    }
                }

                Picker("Section", selection: $viewModel.section) {
                    ForEach(ProfileSection.allCases, id: \.self) { section in
                        Text(section.title)
                    }
                }
                .pickerStyle(.segmented)

                switch viewModel.section {
                case .recipes:
                    recipes(content.recipes)
                    if let latest = content.activity.first {
                        latestActivity(latest)
                    }
                case .activity:
                    activityList(content.activity)
                }
            }
            .padding(.horizontal, 20)
            .padding(.top, 8)
            .padding(.bottom, 24)
        }
        .refreshable {
            await viewModel.load(profiles: profileService, recipes: recipeService)
        }
    }

    @ViewBuilder
    private func recipes(_ recipes: [Recipe]) -> some View {
        if recipes.isEmpty {
            ContentUnavailableView(
                "No recipes yet",
                systemImage: "fork.knife",
                description: Text("Share your first recipe with the plus button in Discover.")
            )
        } else {
            ForEach(recipes) { recipe in
                RecipeCard(recipe: recipe)
            }
        }
    }

    private func latestActivity(_ activity: ProfileActivity) -> some View {
        VStack(alignment: .leading, spacing: 5) {
            Text("A little love from the club")
                .font(.subheadline.weight(.semibold))
            Text(activity.message)
                .font(.footnote)
            HStack(spacing: 4) {
                Text(activity.createdAt, format: .relative(presentation: .named))
                Text("·")
                Button("View all activity →") {
                    viewModel.section = .activity
                }
                .buttonStyle(.plain)
            }
            .font(.footnote)
            .foregroundStyle(Color.clubMutedInk)
        }
        .foregroundStyle(Color.clubInk)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(14)
        .background(Color.clubBlush, in: .rect(cornerRadius: 20))
    }

    @ViewBuilder
    private func activityList(_ activity: [ProfileActivity]) -> some View {
        if activity.isEmpty {
            ContentUnavailableView(
                "All quiet",
                systemImage: "sparkles",
                description: Text("Likes, saves and comments on your recipes show up here.")
            )
        } else {
            ForEach(activity) { item in
                VStack(alignment: .leading, spacing: 4) {
                    Text(item.message)
                        .font(.subheadline)
                        .foregroundStyle(Color.clubInk)
                    Text(item.createdAt, format: .relative(presentation: .named))
                        .font(.footnote)
                        .foregroundStyle(Color.clubMutedInk)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(14)
                .background(Color.clubRaised, in: .rect(cornerRadius: 20))
            }
        }
    }
}

#Preview {
    ProfileView()
        .environment(AppRouter())
        .environment(SavedRecipesStore())
        .environment(SessionStore.preview())
}
