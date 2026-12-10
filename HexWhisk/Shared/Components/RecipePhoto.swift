//
//  RecipePhoto.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct RecipePhoto: View {
    let url: URL?
    var height: CGFloat
    var width: CGFloat? = nil
    var cornerRadius: CGFloat = 18

    var body: some View {
        Color.clubLavender
            .frame(width: width, height: height)
            .frame(maxWidth: width == nil ? .infinity : nil)
            .overlay {
                RemoteImage(url: url)
            }
            .clipShape(.rect(cornerRadius: cornerRadius))
            // Clipping is visual only; without this, the overflowing scaledToFill image still catches taps.
            .contentShape(.rect(cornerRadius: cornerRadius))
            .accessibilityHidden(true)
    }
}

#Preview {
    VStack {
        RecipePhoto(url: SampleData.misoNoodles.photoURL, height: 228)
        RecipePhoto(url: SampleData.strawberryToast.photoURL, height: 92, width: 104)
    }
    .padding()
}
