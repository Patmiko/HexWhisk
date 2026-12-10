//
//  RecipeSortOrder.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

/// The raw values are the API's `sort` query values.
enum RecipeSortOrder: String, CaseIterable, Hashable {
    case mostLoved
    case quickest
    case newest

    var title: String {
        switch self {
        case .mostLoved: "Most loved"
        case .quickest: "Quickest"
        case .newest: "Newest"
        }
    }
}
