//
//  RootTabView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct RootTabView: View {
    @Environment(SessionStore.self) private var session
    @Environment(\.recipeService) private var recipeService
    @State private var router = AppRouter()
    @State private var savedRecipes = SavedRecipesStore()

    var body: some View {
        TabView(selection: $router.selectedTab) {
            Tab(AppTab.discover.title, systemImage: AppTab.discover.systemImage, value: .discover) {
                DiscoverView()
            }
            Tab(AppTab.saved.title, systemImage: AppTab.saved.systemImage, value: .saved) {
                SavedView()
            }
            Tab(AppTab.profile.title, systemImage: AppTab.profile.systemImage, value: .profile) {
                ProfileView()
            }
        }
        .overlay {
            ZStack {
                switch router.presentedOverlay {
                case .menu:
                    NavigationMenuOverlay()
                        .transition(.opacity)
                case .loginPrompt:
                    LoginPromptOverlay()
                        .transition(.opacity)
                case nil:
                    EmptyView()
                }
            }
            .animation(.smooth(duration: 0.25), value: router.presentedOverlay)
        }
        .sheet(item: $router.presentedSheet) { sheet in
            switch sheet {
            case .settings:
                SettingsView()
            case .shareRecipe:
                ShareRecipeView()
            }
        }
        .fullScreenCover(item: $router.presentedAuthRoute) {
            router.finishAuth(session)
        } content: { route in
            AuthFlowView(startRoute: route)
        }
        .task(id: session.generation) {
            // Bookmarks follow the account: fill them after login, empty them after logout.
            if session.isLoggedIn {
                await savedRecipes.refresh(using: recipeService)
            } else {
                savedRecipes.clear()
            }
        }
        .onChange(of: session.hasExpired) { _, hasExpired in
            guard hasExpired else { return }
            session.hasExpired = false
            router.showLoginPrompt()
        }
        .environment(router)
        .environment(savedRecipes)
    }
}

#Preview {
    RootTabView()
        .environment(SessionStore.preview(isLoggedIn: false))
}
