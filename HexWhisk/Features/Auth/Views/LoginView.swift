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

    @State private var email = ""
    @State private var password = ""

    private var canLogIn: Bool {
        !email.isEmpty && !password.isEmpty
    }

    var body: some View {
        AuthScreen {
            AuthHeaderView(subtitle: "Save your cravings, share your creations,\nand find your kind of kitchen chaos.")

            AuthCard {
                ClubTextField(label: "Email address", placeholder: "you@email.com", text: $email, contentType: .username, keyboardType: .emailAddress)
                ClubTextField(label: "Password", placeholder: "Your password", text: $password, contentType: .password, isSecure: true)

                Button("Forgot password?", action: onForgotPassword)
                    .font(.subheadline)
                    .frame(maxWidth: .infinity, alignment: .trailing)

                ClubPrimaryButton(title: "Log in") {}
                    .disabled(!canLogIn)
            }

            Text("or make an entrance with")
                .font(.footnote)
                .foregroundStyle(Color.clubMutedInk)

            ContinueWithAppleButton()

            AuthSwitchPrompt(question: "New to the coven?", actionTitle: "Create account", action: onCreateAccount)

            AuthTermsFooter()
        }
    }
}

#Preview {
    NavigationStack {
        LoginView(onForgotPassword: {}, onCreateAccount: {})
    }
}
