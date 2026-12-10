//
//  NavigationMenuPanel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/11/2026.
//

import SwiftUI

struct NavigationMenuPanel: View {
    @Environment(AppRouter.self) private var router
    @Environment(SessionStore.self) private var session

    var body: some View {
        VStack(spacing: 14) {
            KamiSilhouette(size: 48)
            menuCard
            Text("For Girls/Guys and Enbies")
                .font(.footnote)
                .foregroundStyle(Color.clubMutedInk)
                .multilineTextAlignment(.center)
        }
        .padding(18)
        .background(Color.clubLavender, in: .rect(cornerRadius: 32))
    }

    private var menuCard: some View {
        VStack(spacing: 0) {
            HStack(spacing: 6) {
                tabAction(for: .discover)
                tabAction(for: .saved)
                NavigationMenuQuickAction(title: "Share", systemImage: "plus") {
                    router.presentedOverlay = nil
                    router.requireLogin(session) {
                        router.presentedSheet = .shareRecipe
                    }
                }
            }
            .padding(.horizontal, 10)
            .padding(.top, 10)

            VStack(spacing: 4) {
                NavigationMenuRow(title: "Invite Friends", subtitle: "Share your madness", systemImage: "envelope") {}
                NavigationMenuRow(title: "Help and feedback", subtitle: "Ask for direction", systemImage: "bubble.left") {}
                NavigationMenuRow(title: "About", subtitle: "Find out about us", systemImage: "ellipsis") {}
                NavigationMenuRow(title: "Settings", subtitle: "Change up your settings", systemImage: "gearshape") {
                    router.presentedOverlay = nil
                    router.presentedSheet = .settings
                }
            }
            .padding(.horizontal, 16)
            .padding(.bottom, 10)
        }
        .glassEffect(.regular, in: .rect(cornerRadius: 28))
    }

    private func tabAction(for tab: AppTab) -> some View {
        NavigationMenuQuickAction(title: tab.title, systemImage: tab.systemImage) {
            router.selectedTab = tab
            router.presentedOverlay = nil
        }
    }
}

#Preview {
    NavigationMenuPanel()
        .padding(20)
        .environment(AppRouter())
        .environment(SessionStore.preview())
}
