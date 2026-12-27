//
//  LoginView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//


import SwiftUI

struct LoginView: View {
    let onForgotPassword: () -> Void
    let onCreateAccount: () -> Void
    let onLoggedIn: () -> Void

    @Environment(SessionStore.self) private var session
    @Environment(\.authService) private var authService
    @State private var viewModel = LoginViewModel()

    var body: some View {
        AuthScreen {
            AuthHeaderView(subtitle: "Save your cravings, share your creations,\nand find your kind of kitchen chaos.")

            AuthCard {
                ClubTextField(label: "Email address", placeholder: "you@email.com", text: $viewModel.email, contentType: .username, keyboardType: .emailAddress)
                ClubTextField(label: "Password", placeholder: "Your password", text: $viewModel.password, contentType: .password, isSecure: true)

                Button("Forgot password?", action: onForgotPassword)
                    .font(.subheadline)
                    .frame(maxWidth: .infinity, alignment: .trailing)

                if let status = viewModel.status {
                    AuthStatusMessage(status: status)
                }

                if viewModel.needsVerification {
                    Button("Resend verification email") {
                        Task { await viewModel.resendVerification(using: authService) }
                    }
                    .font(.subheadline)
                    .disabled(viewModel.isResending)
                }

                ClubPrimaryButton(title: "Log in", isLoading: viewModel.isSubmitting) {
                    Task {
                        if await viewModel.logIn(using: session) {
                            onLoggedIn()
                        }
                    }
                }
                .disabled(!viewModel.canLogIn)
            }

            AuthSwitchPrompt(question: "New to the coven?", actionTitle: "Create account", action: onCreateAccount)

            AuthTermsFooter()
        }
    }
}

#Preview {
    NavigationStack {
        LoginView(onForgotPassword: {}, onCreateAccount: {}, onLoggedIn: {})
    }
    .environment(SessionStore.preview(isLoggedIn: false))
}
