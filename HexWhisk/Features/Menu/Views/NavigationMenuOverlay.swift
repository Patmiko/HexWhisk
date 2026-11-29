//
//  NavigationMenuOverlay.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/11/2026.
//

import SwiftUI

struct NavigationMenuOverlay: View {
    @Environment(AppRouter.self) private var router

    var body: some View {
        DimmedOverlay {
            router.presentedOverlay = nil
        } content: {
            NavigationMenuPanel()
        }
    }
}

#Preview {
    NavigationMenuOverlay()
        .environment(AppRouter())
}
