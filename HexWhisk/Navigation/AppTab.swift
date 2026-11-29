//
//  AppTab.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import Foundation

enum AppTab: Hashable, CaseIterable {
    case discover
    case saved
    case profile

    var title: String {
        switch self {
        case .discover: "Discover"
        case .saved: "Saved"
        case .profile: "Profile"
        }
    }

    var navigationTitle: String {
        switch self {
        case .discover: "Hex & Whisk"
        case .saved: "Your spellbook"
        case .profile: "My profile"
        }
    }

    var systemImage: String {
        switch self {
        case .discover: "safari.fill"
        case .saved: "bookmark.fill"
        case .profile: "person.fill"
        }
    }
}
