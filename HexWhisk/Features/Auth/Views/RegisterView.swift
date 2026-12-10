//
//  RegisterView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//


import SwiftUI

struct RegisterView: View {
    let onSignIn: () -> Void
    let onRegistered: (_ email: String) -> Void

    @Environment(\.authService) private var authService
    @State private var viewModel = RegisterViewModel()

    var body: some View {
        AuthScreen {
            AuthHeaderView(subtitle: "Make an entrance")

            AuthCard {
                ClubTextField(label: "Email address", placeholder: "you@email.com", text: $viewModel.email, contentType: .username, keyboardType: .emailAddress)
                ClubTextField(label: "Nickname", placeholder: "What should we call you?", text: $viewModel.nickname, contentType: .nickname)
                ClubTextField(label: "Password", placeholder: "Create a password", text: $viewModel.password, contentType: .newPassword, isSecure: true)
                ClubTextField(label: "Re-type Password", placeholder: "Type it again", text: $viewModel.repeatedPassword, contentType: .newPassword, isSecure: true)

                if let problem = viewModel.problem {
                    AuthStatusMessage(status: .error(problem))
                } else if let status = viewModel.status {
                    AuthStatusMessage(status: status)
                }

                ClubPrimaryButton(title: "Register", isLoading: viewModel.isSubmitting) {
                    Task {
                        if let email = await viewModel.register(using: authService) {
                            onRegistered(email)
                        }
                    }
                }
                .disabled(!viewModel.canRegister)
            }

            AuthSwitchPrompt(question: "Already have an account?", actionTitle: "Sign in", action: onSignIn)

            AuthTermsFooter()
        }
    }
}

#Preview {
    NavigationStack {
        RegisterView(onSignIn: {}, onRegistered: { _ in })
    }
}
