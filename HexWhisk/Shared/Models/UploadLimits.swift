//
//  UploadLimits.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// How many files and how large, as the server enforces it (`GET /config/upload-limits`).
struct UploadLimits: Decodable, Hashable {
    let maxRecipeMedia: Int
    let maxCommentImages: Int
    let maxImageBytes: Int
    let maxVideoBytes: Int
    let imageTypes: [String]
    let videoTypes: [String]

    /// The server's values at the time of writing, used until the real ones load.
    static let fallback = UploadLimits(
        maxRecipeMedia: 10,
        maxCommentImages: 4,
        maxImageBytes: 10 * 1_048_576,
        maxVideoBytes: 200 * 1_048_576,
        imageTypes: ["image/png", "image/jpeg", "image/heic", "image/heif", "image/webp", "image/gif"],
        videoTypes: ["video/mp4", "video/quicktime"]
    )
}
