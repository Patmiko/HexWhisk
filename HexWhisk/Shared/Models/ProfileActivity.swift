//
//  ProfileActivity.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


import Foundation

struct ProfileActivity: Identifiable, Hashable, Decodable {
    let id: String
    let message: String
    let createdAt: Date
    /// The recipe the activity is about, so its row can open it.
    let recipeID: String?

    init(id: String, message: String, createdAt: Date, recipeID: String? = nil) {
        self.id = id
        self.message = message
        self.createdAt = createdAt
        self.recipeID = recipeID
    }

    private enum CodingKeys: String, CodingKey {
        case id, message, createdAt
        case recipeID = "recipeId"
    }
}
