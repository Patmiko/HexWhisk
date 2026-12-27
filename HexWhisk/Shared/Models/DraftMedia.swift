//
//  DraftMedia.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Foundation

/// A photo or video picked for a new recipe, before it's uploaded.
struct DraftMedia: Identifiable, Hashable {
    let id = UUID()
    let kind: MediaKind
    /// The photo itself, or a JPEG still frame of the video, used as its thumbnail.
    let imageData: Data
    /// The video, copied into the temporary folder so it's never held in memory. `nil` for photos.
    let videoURL: URL?
    /// What the server reads to tell photos from videos, e.g. `image/heic` or `video/quicktime`.
    let mimeType: String
    let filename: String

    /// Removes the copied video once it's uploaded or no longer wanted.
    func deleteTemporaryFile() {
        if let videoURL {
            try? FileManager.default.removeItem(at: videoURL)
        }
    }
}
