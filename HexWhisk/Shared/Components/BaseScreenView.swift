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

    var body: some View {
        NavigationStack {
            content
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(Color.clubBackground.ignoresSafeArea())
                .navigationTitle(title)
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        NavigationMenuButton()
                    }
                    .sharedBackgroundVisibility(.hidden)
                }
                .navigationDestination(for: Recipe.self) { recipe in
                    RecipeDetailView(recipe: recipe)
                }
        }
    }
}

#Preview {
    BaseScreenView(title: "Base") {
        Text("Content")
    }
    .environment(AppRouter())
}
