//
//  LoginRequiredView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import SwiftUI

/// Explains why a tab is empty while logged out, with buttons to log in or sign up.
/// Tabs stay visible for guests (they're never hidden or disabled); this fills them instead.
struct LoginRequiredView: View {
    let title: String
    let systemImage: String
    let message: String

    @Environment(AppRouter.self) private var router

    var body: some View {
        ContentUnavailableView {
            Label(title, systemImage: systemImage)
        } description: {
            Text(message)
        } actions: {
            Button("Log in") {
                router.openAuth(.login)
            }
            .buttonStyle(.glassProminent)
            Button("Create account") {
                router.openAuth(.register)
            }
        }
    }
}

#Preview {
    LoginRequiredView(title: "Your spellbook is locked", systemImage: "lock.fill", message: "Log in to keep the recipes you love.")
        .environment(AppRouter())
}
