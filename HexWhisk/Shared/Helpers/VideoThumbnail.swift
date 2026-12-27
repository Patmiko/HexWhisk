//
//  VideoThumbnail.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import AVFoundation
import UIKit

/// The still frame shown for a video before it plays.
enum VideoThumbnail {
    /// The first frame as JPEG, at most 1280 points wide or tall.
    static func jpegData(forVideoAt url: URL) async throws -> Data {
        let generator = AVAssetImageGenerator(asset: AVURLAsset(url: url))
        // Without this, portrait videos give sideways thumbnails.
        generator.appliesPreferredTrackTransform = true
        generator.maximumSize = CGSize(width: 1280, height: 1280)
        let (image, _) = try await generator.image(at: .zero)
        guard let data = UIImage(cgImage: image).jpegData(compressionQuality: 0.8) else {
            throw CocoaError(.fileReadCorruptFile)
        }
        return data
    }
}
