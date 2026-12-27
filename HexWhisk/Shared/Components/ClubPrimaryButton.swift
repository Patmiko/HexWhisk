//
//  ClubPrimaryButton.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//


import SwiftUI

struct ClubPrimaryButton: View {
    let title: String
    /// Shows a spinner instead of the title and ignores taps, while the action is running.
    var isLoading = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            ZStack {
                Text(title)
                    .opacity(isLoading ? 0 : 1)
                if isLoading {
                    ProgressView()
                }
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(.glassProminent)
        .controlSize(.large)
        .allowsHitTesting(!isLoading)
        .accessibilityLabel(isLoading ? "\(title), in progress" : title)
    }
}

#Preview {
    VStack {
        ClubPrimaryButton(title: "Log in") {}
        ClubPrimaryButton(title: "Log in", isLoading: true) {}
    }
    .padding()
}
