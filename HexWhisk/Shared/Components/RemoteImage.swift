//
//  RemoteImage.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import SwiftUI

/// Loads an image from the server and fills its frame: a soft color while loading or when there is
/// no image, and an SF Symbol if loading fails.
///
/// Preview data can point at an image in the asset catalog with `URL.sampleAsset(_:)`.
struct RemoteImage: View {
    let url: URL?
    var placeholderSymbol = "fork.knife"

    var body: some View {
        Color.clubLavender
            .overlay {
                if let assetName = url?.sampleAssetName {
                    filled(Image(assetName))
                } else {
                    AsyncImage(url: url) { phase in
                        switch phase {
                        case .success(let image):
                            filled(image)
                        case .failure:
                            symbol("photo.badge.exclamationmark")
                        case .empty:
                            if url == nil {
                                symbol(placeholderSymbol)
                            }
                        @unknown default:
                            EmptyView()
                        }
                    }
                }
            }
    }

    private func filled(_ image: Image) -> some View {
        image
            .resizable()
            .scaledToFill()
    }

    private func symbol(_ name: String) -> some View {
        Image(systemName: name)
            .font(.title2)
            .foregroundStyle(Color.clubMutedInk)
    }
}

#Preview {
    VStack {
        RemoteImage(url: .sampleAsset("RecipeMisoNoodles"))
            .frame(height: 160)
            .clipShape(.rect(cornerRadius: 18))
        RemoteImage(url: nil)
            .frame(height: 80)
            .clipShape(.rect(cornerRadius: 18))
    }
    .padding()
}
