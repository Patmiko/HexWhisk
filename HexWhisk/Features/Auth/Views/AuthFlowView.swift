//
//  AuthFlowView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct AuthFlowView: View {
    let startRoute: AuthRoute

    @Environment(\.dismiss) private var dismiss
    @State private var path: [AuthRoute] = []

    var body: some View {
        NavigationStack(path: $path) {
            screen(for: startRoute)
                .toolbar {
                    ToolbarItem(placement: .topBarLeading) {
                        Button("Close", systemImage: "chevron.left") {
                            dismiss()
                        }
                    }
                }
                .navigationDestination(for: AuthRoute.self) { route in
                    screen(for: route)
                }
        }
    }

    @ViewBuilder
    private func screen(for route: AuthRoute) -> some View {
        switch route {
        case .login:
            LoginView(
                onForgotPassword: { show(.resetPassword) },
                onCreateAccount: { show(.register) },
                onLoggedIn: { dismiss() }
            )
        case .register:
            RegisterView(onSignIn: { show(.login) }, onRegistered: { show(.checkInbox(email: $0)) })
        case .resetPassword:
            ResetPasswordView()
        case .checkInbox(let email):
            CheckInboxView(email: email) { show(.login) }
        }
    }

    private func show(_ route: AuthRoute) {
        if route == startRoute {
            path.removeAll()
        } else if let index = path.firstIndex(of: route) {
            path.removeLast(path.count - index - 1)
        } else {
            path.append(route)
        }
    }
}

#Preview {
    AuthFlowView(startRoute: .login)
        .environment(SessionStore.preview(isLoggedIn: false))
}
