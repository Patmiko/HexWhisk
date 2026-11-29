//
//  ProfileActivity.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation

struct ProfileActivity: Identifiable, Codable, Hashable {
    let id: String
    let message: String
    let createdAt: Date
}
