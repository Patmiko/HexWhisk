//
//  DimmedOverlay.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct DimmedOverlay<Content: View>: View {
    let onDismiss: () -> Void
    @ViewBuilder let content: Content

    var body: some View {
        ZStack {
            Color.black.opacity(0.3)
                .ignoresSafeArea()
                .onTapGesture(perform: onDismiss)
                .accessibilityHidden(true)

            content
                .padding(.horizontal, 20)
                .accessibilityAddTraits(.isModal)
        }
        .accessibilityAction(.escape, onDismiss)
    }
}

#Preview {
    DimmedOverlay(onDismiss: {}) {
        Text("Content")
            .padding()
            .background(.background, in: .rect(cornerRadius: 16))
    }
}
