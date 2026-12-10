//
//  CheckInboxView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import SwiftUI

/// Shown after registering: the account works once the email is verified.
struct CheckInboxView: View {
    let onLogIn: () -> Void

    @Environment(\.authService) private var authService
    @State private var viewModel: CheckInboxViewModel

    init(email: String, onLogIn: @escaping () -> Void) {
        self.onLogIn = onLogIn
        _viewModel = State(initialValue: CheckInboxViewModel(email: email))
    }

    var body: some View {
        AuthScreen {
            VStack(spacing: 12) {
                Image(systemName: "envelope.badge.fill")
                    .font(.system(size: 56))
                    .foregroundStyle(.tint)
                    .symbolEffect(.bounce, options: .nonRepeating)
                    .accessibilityHidden(true)
                Text("Check your inbox")
                    .font(.largeTitle.bold())
                    .foregroundStyle(Color.clubInk)
                Text("We sent a link to **\(viewModel.email)**. Open it to verify your email, then come back and log in.")
                    .font(.subheadline)
                    .foregroundStyle(Color.clubMutedInk)
            }
            .multilineTextAlignment(.center)

            AuthCard {
                if let status = viewModel.status {
                    AuthStatusMessage(status: status)
                }

                ClubPrimaryButton(title: "Log in", action: onLogIn)

                Button("Resend the email") {
                    Task { await viewModel.resend(using: authService) }
                }
                .font(.subheadline)
                .disabled(viewModel.isResending)
            }
        }
    }
}

#Preview {
    NavigationStack {
        CheckInboxView(email: "mika@hexwhisk.app") {}
    }
}
