//
//  GalleryVideoPage.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import AVKit
import SwiftUI

/// A video in the recipe gallery: its thumbnail with a play button, then the player once tapped.
struct GalleryVideoPage: View {
    let media: RecipeMedia

    @State private var player: AVPlayer?

    var body: some View {
        Group {
            if let player {
                VideoPlayer(player: player)
            } else {
                Button {
                    let player = AVPlayer(url: media.url)
                    self.player = player
                    player.play()
                } label: {
                    RemoteImage(url: media.thumbnailURL, placeholderSymbol: "video")
                        .overlay {
                            Image(systemName: "play.circle.fill")
                                .font(.system(size: 52))
                                .foregroundStyle(.white)
                                .shadow(radius: 6)
                        }
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Play video")
            }
        }
        // Swiping to another page stops the sound.
        .onDisappear {
            player?.pause()
        }
    }
}
