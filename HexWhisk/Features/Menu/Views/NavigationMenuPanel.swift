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
    @Environment(\.openURL) private var openURL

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
                inviteRow
                NavigationMenuRow(title: "Help and feedback", subtitle: "Ask for direction", systemImage: "bubble.left") {
                    router.presentedOverlay = nil
                    openURL(AppLinks.help)
                }
                NavigationMenuRow(title: "About", subtitle: "Find out about us", systemImage: "ellipsis") {
                    router.presentedOverlay = nil
                    openURL(AppLinks.about)
                }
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

    /// Shares a link to your profile. Guests are asked to log in first, since they have no profile.
    @ViewBuilder
    private var inviteRow: some View {
        if let profile = session.profile {
            ShareLink(item: AppLinks.profile(handle: profile.creator.handle), message: Text("Cook with me on HexWhisk")) {
                NavigationMenuRowLabel(
                    title: "Invite Friends",
                    subtitle: profile.isPublic ? "Share your madness" : "Your profile is private, so friends see only your name",
                    systemImage: "envelope"
                )
            }
            .buttonStyle(.plain)
        } else {
            NavigationMenuRow(title: "Invite Friends", subtitle: "Share your madness", systemImage: "envelope") {
                router.presentedOverlay = nil
                router.requireLogin(session) {}
            }
        }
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
