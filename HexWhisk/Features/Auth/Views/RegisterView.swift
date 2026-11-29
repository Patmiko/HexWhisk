//
//  RegisterView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct RegisterView: View {
    let onSignIn: () -> Void

    @State private var email = ""
    @State private var nickname = ""
    @State private var password = ""
    @State private var repeatedPassword = ""

    private var canRegister: Bool {
        !email.isEmpty && !nickname.isEmpty && !password.isEmpty && password == repeatedPassword
    }

    var body: some View {
        AuthScreen {
            AuthHeaderView(subtitle: "Make an entrance")

            AuthCard {
                ClubTextField(label: "Email address", placeholder: "you@email.com", text: $email, contentType: .username, keyboardType: .emailAddress)
                ClubTextField(label: "Nickname", placeholder: "What should we call you?", text: $nickname, contentType: .nickname)
                ClubTextField(label: "Password", placeholder: "Create a password", text: $password, contentType: .newPassword, isSecure: true)
                ClubTextField(label: "Re-type Password", placeholder: "Type it again", text: $repeatedPassword, contentType: .newPassword, isSecure: true)

                ClubPrimaryButton(title: "Register") {}
                    .disabled(!canRegister)
            }

            AuthSwitchPrompt(question: "Already have an account?", actionTitle: "Sign in", action: onSignIn)

            AuthTermsFooter()
        }
    }
}

#Preview {
    NavigationStack {
        RegisterView(onSignIn: {})
    }
}
