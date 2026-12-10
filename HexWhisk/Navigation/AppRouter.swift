//
//  AppRouter.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//


import Observation

@Observable
final class AppRouter {
    var selectedTab: AppTab = .discover
    var presentedOverlay: AppOverlay?
    var presentedSheet: AppSheet?
    var presentedAuthRoute: AuthRoute?

    /// What the user tried to do while logged out. It runs once they log in, and is dropped if they don't.
    private var pendingAction: (() -> Void)?

    /// The login gate: runs `action` when logged in, otherwise shows the login prompt and runs it after login.
    func requireLogin(_ session: SessionStore, perform action: @escaping () -> Void) {
        if session.isLoggedIn {
            action()
        } else {
            pendingAction = action
            showLoginPrompt()
        }
    }

    /// Shows the login prompt. Router sheets close first, because the overlay would sit underneath them.
    func showLoginPrompt() {
        presentedSheet = nil
        presentedOverlay = .loginPrompt
    }

    /// The user closed the prompt without logging in.
    func dismissLoginPrompt() {
        presentedOverlay = nil
        pendingAction = nil
    }

    /// Opens a login or register screen from the prompt, keeping the pending action.
    func openAuth(_ route: AuthRoute) {
        presentedOverlay = nil
        presentedAuthRoute = route
    }

    /// Called when the auth screens close: runs the pending action if the user logged in.
    func finishAuth(_ session: SessionStore) {
        let action = pendingAction
        pendingAction = nil
        if session.isLoggedIn {
            presentedOverlay = nil
            action?()
        }
    }
}
