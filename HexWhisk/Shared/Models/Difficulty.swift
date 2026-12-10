//
//  Difficulty.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

enum Difficulty: String, Codable, CaseIterable, Hashable {
    case easy
    case medium
    case hard

    var title: String {
        switch self {
        case .easy: "Easy"
        case .medium: "Medium"
        case .hard: "Hard"
        }
    }
}
