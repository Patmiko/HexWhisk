//
//  URL+SampleAsset.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

extension URL {
    private static let sampleAssetScheme = "sample-asset"

    /// Points at an image in the asset catalog, so `SampleData` and previews can show real photos.
    /// Only `RemoteImage` understands these URLs; they never come from the server.
    static func sampleAsset(_ name: String) -> URL? {
        var components = URLComponents()
        components.scheme = sampleAssetScheme
        components.host = name
        return components.url
    }

    /// The asset name, when this is a `sampleAsset(_:)` URL.
    var sampleAssetName: String? {
        scheme == Self.sampleAssetScheme ? host() : nil
    }
}
