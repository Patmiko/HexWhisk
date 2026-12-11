//
//  NavigationMenuRow.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct NavigationMenuRow: View {
    let title: String
    let subtitle: String
    let systemImage: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            NavigationMenuRowLabel(title: title, subtitle: subtitle, systemImage: systemImage)
        }
        .buttonStyle(.plain)
    }
}

#Preview {
    NavigationMenuRow(title: "Invite Friends", subtitle: "Share your madness", systemImage: "envelope") {}
        .padding()
}
