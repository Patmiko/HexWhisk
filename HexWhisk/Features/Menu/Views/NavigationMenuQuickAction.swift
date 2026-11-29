//
//  NavigationMenuQuickAction.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct NavigationMenuQuickAction: View {
    let title: String
    let systemImage: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(spacing: 6) {
                Image(systemName: systemImage)
                    .font(.body)
                Text(title)
                    .font(.footnote.weight(.medium))
            }
            .frame(maxWidth: .infinity, minHeight: 56)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
    }
}

#Preview {
    NavigationMenuQuickAction(title: "Saved", systemImage: "bookmark.fill") {}
}
