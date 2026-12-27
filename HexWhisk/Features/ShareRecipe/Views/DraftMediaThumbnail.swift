//
//  DraftMediaThumbnail.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import SwiftUI

/// One picked photo or video in the share form's strip, with a ✕ to remove it.
struct DraftMediaThumbnail: View {
    let media: DraftMedia
    let isCover: Bool
    let onRemove: () -> Void

    var body: some View {
        preview
            .frame(width: 94, height: 64)
            .clipShape(.rect(cornerRadius: 14))
            .overlay {
                if media.kind == .video {
                    Image(systemName: "play.fill")
                        .font(.caption)
                        .foregroundStyle(.white)
                        .padding(6)
                        .background(.black.opacity(0.45), in: .circle)
                }
            }
            .overlay(alignment: .bottomLeading) {
                if isCover {
                    Text("Cover")
                        .font(.caption2.weight(.semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(.black.opacity(0.45), in: .capsule)
                        .padding(4)
                }
            }
            .overlay(alignment: .topTrailing) {
                Button(media.kind == .video ? "Remove video" : "Remove photo", systemImage: "xmark", action: onRemove)
                    .labelStyle(.iconOnly)
                    .font(.caption2.weight(.bold))
                    .foregroundStyle(.white)
                    .padding(5)
                    .background(.black.opacity(0.45), in: .circle)
                    .padding(3)
            }
    }

    @ViewBuilder
    private var preview: some View {
        if let image = UIImage(data: media.imageData) {
            Image(uiImage: image)
                .resizable()
                .scaledToFill()
                .accessibilityHidden(true)
        } else {
            Color.clubLavender
        }
    }
}
