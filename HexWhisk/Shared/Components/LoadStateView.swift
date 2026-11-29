//
//  LoadStateView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

/// Shows a spinner while loading, an error with Retry on failure, and the content once loaded.
struct LoadStateView<Value, Content: View>: View {
    let state: LoadState<Value>
    let retry: () async -> Void
    @ViewBuilder let content: (Value) -> Content

    var body: some View {
        switch state {
        case .loading:
            ProgressView()
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        case .failed(let message):
            ContentUnavailableView {
                Label("Something went sideways", systemImage: "exclamationmark.triangle")
            } description: {
                Text(message)
            } actions: {
                Button("Try again") {
                    Task { await retry() }
                }
            }
        case .loaded(let value):
            content(value)
        }
    }
}

#Preview {
    LoadStateView(state: LoadState<String>.failed("The kitchen is closed."), retry: {}) { value in
        Text(value)
    }
}
