//
//  NavigationMenuRowLabel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import SwiftUI

/// The look of a menu row, shared by plain rows and the Invite row's `ShareLink`.
struct NavigationMenuRowLabel: View {
    let title: String
    let subtitle: String
    let systemImage: String

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: systemImage)
                .font(.body)
                .frame(width: 24)
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(.body)
                Text(subtitle)
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, minHeight: 60, alignment: .leading)
        .contentShape(.rect)
    }
}
