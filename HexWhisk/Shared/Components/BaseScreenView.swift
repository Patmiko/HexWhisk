//
//  BaseScreenView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct BaseScreenView<Content: View>: View {
    let title: String
    @ViewBuilder let content: Content

    /// Kept shorter than the screens' top padding (6–10 pt) so content at rest isn't faded.
    private let topFadeHeight: CGFloat = 12
    /// How opaque the bar gets once content scrolls under it.
    private let scrolledBarOpacity: Double = 0.90
    /// Points of scrolling before the bar counts as scrolled, so tiny nudges don't flicker it.
    private let scrolledThreshold: CGFloat = 4

    @State private var isScrolled = false

    /// The bar and the fade share one color, so there is no seam where the bar ends.
    private var barColor: Color {
        Color.clubBackground.opacity(isScrolled ? scrolledBarOpacity : 1)
    }

    var body: some View {
        NavigationStack {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                // Watches the first scroll view inside the screen's content.
                .onScrollGeometryChange(for: Bool.self) { geometry in
                    geometry.contentOffset.y + geometry.contentInsets.top > scrolledThreshold
                } action: { _, isNowScrolled in
                    withAnimation(.easeInOut(duration: 0.2)) {
                        isScrolled = isNowScrolled
                    }
                }
                // Our own fade replaces the system blur, so the two don't stack.
                .scrollEdgeEffectHidden(true, for: .top)
                .overlay(alignment: .top) {
                    topFade
                }
                .background(Color.clubBackground.ignoresSafeArea())
                .navigationTitle(title)
                .navigationBarTitleDisplayMode(.inline)
                .toolbarBackground(barColor, for: .navigationBar)
                .toolbarBackgroundVisibility(.visible, for: .navigationBar)
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        NavigationMenuButton()
                    }
                    .sharedBackgroundVisibility(.hidden)
                }
                .navigationDestination(for: Recipe.self) { recipe in
                    RecipeDetailView(recipe: recipe)
                }
                .navigationDestination(for: Creator.self) { creator in
                    CreatorProfileView(creator: creator)
                }
        }
    }

    /// Fades content into the bar as it scrolls underneath. Invisible at rest,
    /// because it only blends the background color into itself.
    private var topFade: some View {
        LinearGradient(
            colors: [barColor, Color.clubBackground.opacity(0)],
            startPoint: .top,
            endPoint: .bottom
        )
        .frame(height: topFadeHeight)
        // Purely visual: it must never take taps from the content below it.
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

#Preview {
    BaseScreenView(title: "Base") {
        Text("Content")
    }
    .environment(AppRouter())
}
