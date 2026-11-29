//
//  ContinueWithAppleButton.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import AuthenticationServices
import SwiftUI

struct ContinueWithAppleButton: View {
    var height: CGFloat = 50

    @Environment(\.colorScheme) private var colorScheme

    var body: some View {
        SignInWithAppleButton(.continue) { request in
            request.requestedScopes = [.fullName, .email]
        } onCompletion: { _ in
        }
        .signInWithAppleButtonStyle(colorScheme == .dark ? .white : .black)
        .frame(height: height)
        .clipShape(.capsule)
    }
}

#Preview {
    ContinueWithAppleButton()
        .padding()
}
