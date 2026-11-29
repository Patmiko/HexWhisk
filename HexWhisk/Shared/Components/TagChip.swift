//
//  TagChip.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct TagChip: View {
    let title: String
    let isSelected: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(isSelected ? "\(title) ×" : title)
                .font(.caption.weight(.semibold))
                .foregroundStyle(isSelected ? Color.clubBackground : Color.clubInk)
                .padding(.horizontal, 12)
                .padding(.vertical, 8)
                .background(isSelected ? Color.clubInk : Color.clubLavender, in: .capsule)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}

#Preview {
    HStack {
        TagChip(title: "Vegetarian", isSelected: true) {}
        TagChip(title: "Spicy", isSelected: false) {}
    }
}
