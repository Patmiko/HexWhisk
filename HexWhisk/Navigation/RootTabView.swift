//
//  RootTabView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct RootTabView: View {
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
        .fullScreenCover(item: $router.presentedAuthRoute) { route in
            AuthFlowView(startRoute: route)
        }
        .environment(router)
        .environment(savedRecipes)
    }
}

#Preview {
    RootTabView()
        .environment(SessionStore.preview(isLoggedIn: false))
}
