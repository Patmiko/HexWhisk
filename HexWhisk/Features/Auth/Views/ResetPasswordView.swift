//
//  ResetPasswordView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct ResetPasswordView: View {
    @State private var email = ""

    var body: some View {
        AuthScreen {
            AuthHeaderView(subtitle: "Get your account back and go back to causing Mischief")

            AuthCard {
                ClubTextField(label: "Email address", placeholder: "you@email.com", text: $email, contentType: .emailAddress, keyboardType: .emailAddress)

                ClubPrimaryButton(title: "Reset Password") {}
                    .disabled(email.isEmpty)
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
