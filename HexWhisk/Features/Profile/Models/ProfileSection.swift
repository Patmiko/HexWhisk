//
//  ProfileSection.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

enum ProfileSection: CaseIterable, Hashable {
    case recipes
    case activity

    var title: String {
        switch self {
        case .recipes: "Recipes"
        case .activity: "Activity"
        }
    }
}
