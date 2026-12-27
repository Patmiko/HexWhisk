//
//  ResetPasswordView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//


import SwiftUI

struct ResetPasswordView: View {
    @Environment(\.authService) private var authService
    @State private var viewModel = ResetPasswordViewModel()

    var body: some View {
        AuthScreen {
            AuthHeaderView(subtitle: "Get your account back and go back to causing Mischief")

            AuthCard {
                ClubTextField(label: "Email address", placeholder: "you@email.com", text: $viewModel.email, contentType: .emailAddress, keyboardType: .emailAddress)

                if let status = viewModel.status {
                    AuthStatusMessage(status: status)
                }

                ClubPrimaryButton(title: "Reset Password", isLoading: viewModel.isSubmitting) {
                    Task { await viewModel.requestReset(using: authService) }
                }
                .disabled(!viewModel.canSubmit)
            }

            AuthTermsFooter()
        }
    }
}

#Preview {
    NavigationStack {
        ResetPasswordView()
    }
}
