//
//  RecipeQuery.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// Filters for `GET /recipes`. Empty values are left out of the request.
struct RecipeQuery: Hashable {
    var text = ""
    var tags: Set<RecipeTag> = []
    var sortOrder: RecipeSortOrder = .newest
    /// Only recipes by this cook, for profile pages.
    var authorID: Creator.ID?
    var limit = 50
    var offset = 0

    var queryItems: [URLQueryItem] {
        var items = [
            URLQueryItem(name: "sort", value: sortOrder.rawValue),
            URLQueryItem(name: "limit", value: String(limit)),
            URLQueryItem(name: "offset", value: String(offset)),
        ]
        let trimmedText = text.trimmingCharacters(in: .whitespacesAndNewlines)
        if !trimmedText.isEmpty {
            items.append(URLQueryItem(name: "q", value: trimmedText))
        }
        if !tags.isEmpty {
            // Sorted so the same filters always build the same URL.
            items.append(URLQueryItem(name: "tags", value: tags.map(\.rawValue).sorted().joined(separator: ",")))
        }
        if let authorID {
            items.append(URLQueryItem(name: "authorId", value: authorID))
        }
        return items
    }
}
