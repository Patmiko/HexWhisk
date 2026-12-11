//
//  RecipeGalleryView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import SwiftUI

/// Swipes through a recipe's photos and videos. Falls back to the single cover when there's no gallery.
struct RecipeGalleryView: View {
    let media: [RecipeMedia]
    let coverURL: URL?
    var height: CGFloat = 228

    @State private var selection: RecipeMedia.ID?

    var body: some View {
        if media.isEmpty {
            RecipePhoto(url: coverURL, height: height)
        } else {
            TabView(selection: $selection) {
                ForEach(media) { item in
                    page(for: item)
                        .tag(Optional(item.id))
                }
            }
            .tabViewStyle(.page)
            .frame(height: height)
            .background(Color.clubLavender)
            .clipShape(.rect(cornerRadius: 18))
            .overlay(alignment: .topTrailing) {
                counter
            }
        }
    }

    @ViewBuilder
    private func page(for item: RecipeMedia) -> some View {
        switch item.kind {
        case .image:
            RemoteImage(url: item.url)
                .accessibilityHidden(true)
        case .video:
            GalleryVideoPage(media: item)
        }
    }

    /// "2 / 5", for galleries with more than one item.
    @ViewBuilder
    private var counter: some View {
        if media.count > 1 {
            let index = media.firstIndex { $0.id == selection } ?? 0
            Text("\(index + 1) / \(media.count)")
                .font(.caption.weight(.semibold))
                .foregroundStyle(.white)
                .padding(.horizontal, 8)
                .padding(.vertical, 4)
                .background(.black.opacity(0.45), in: .capsule)
                .padding(10)
        }
    }
}

#Preview {
    RecipeGalleryView(media: [], coverURL: SampleData.misoNoodles.photoURL)
        .padding()
}
