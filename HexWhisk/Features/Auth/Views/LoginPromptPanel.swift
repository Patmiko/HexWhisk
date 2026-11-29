//
//  LoginPromptPanel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct LoginPromptPanel: View {
    @Environment(AppRouter.self) private var router

    var body: some View {
        VStack(spacing: 14) {
            VStack(spacing: 12) {
                KamiSilhouette(size: 80)
                Text("Looks like you’re not logged in")
                    .font(.title3.bold())
                    .foregroundStyle(Color.clubInk)
                    .multilineTextAlignment(.center)
            }
            .padding(.bottom, 8)

            AuthCard {
                ClubPrimaryButton(title: "Log in") {
                    open(.login)
                }

                ContinueWithAppleButton(height: 46)

                HStack(spacing: 4) {
                    Text("No account?")
                        .foregroundStyle(Color.clubInk)
                    Button("Sign up") {
                        open(.register)
                    }
                }
                .font(.subheadline)
            }
        }
        .padding(18)
        .background(Color.clubLavender, in: .rect(cornerRadius: 32))
    }

    private func open(_ route: AuthRoute) {
        router.presentedOverlay = nil
        router.presentedAuthRoute = route
    }
}

#Preview {
    LoginPromptPanel()
        .padding(20)
        .environment(AppRouter())
}
