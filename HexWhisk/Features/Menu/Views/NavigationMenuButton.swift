//
//  NavigationMenuButton.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import SwiftUI

struct NavigationMenuButton: View {
    @Environment(AppRouter.self) private var router

    var body: some View {
        Button {
            router.presentedOverlay = .menu
        } label: {
            Image(systemName: "line.3.horizontal")
                .foregroundStyle(.tint)
        }
        .accessibilityLabel("Menu")
    }
}

#Preview {
    NavigationStack {
        Text("Content")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    NavigationMenuButton()
                }
            }
    }
    .environment(AppRouter())
}
