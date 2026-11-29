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

    var id: Self { self }
}
