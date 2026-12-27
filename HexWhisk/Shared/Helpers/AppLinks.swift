//
//  AppLinks.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation

/// MOCK LINKS: hexwhisk.app doesn't exist yet. These URLs are placeholders for the
/// course project. Replace them when the website (and profile pages) go live.
enum AppLinks {
    static let help = website.appending(path: "help")
    static let about = website.appending(path: "about")

    /// A cook's public page, e.g. `https://hexwhisk.app/@mikamoon`.
    static func profile(handle: String) -> URL {
        website.appending(path: "@\(handle)")
    }

    private static let website: URL = {
        guard let url = URL(string: "https://hexwhisk.app") else {
            preconditionFailure("The website address is invalid.")
        }
        return url
    }()
}
