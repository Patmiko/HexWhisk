//
//  AuthRoute.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//


enum AuthRoute: Hashable, Identifiable {
    case login
    case register
    case resetPassword
    /// After registering: asks the user to verify the email that was sent.
    case checkInbox(email: String)

    var id: Self { self }
}
