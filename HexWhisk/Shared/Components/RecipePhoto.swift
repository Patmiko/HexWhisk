//
//  RecipePhoto.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct RecipePhoto: View {
    let name: String
    var height: CGFloat
    var width: CGFloat? = nil
    var cornerRadius: CGFloat = 18

    var body: some View {
        Color.clubLavender
            .frame(width: width, height: height)
            .frame(maxWidth: width == nil ? .infinity : nil)
            .overlay {
                Image(name)
                    .resizable()
                    .scaledToFill()
            }
            .clipShape(.rect(cornerRadius: cornerRadius))
            // Clipping is visual only; without this, the overflowing scaledToFill image still catches taps.
            .contentShape(.rect(cornerRadius: cornerRadius))
            .accessibilityHidden(true)
    }
}

#Preview {
    VStack {
        RecipePhoto(name: SampleData.misoNoodles.photoName, height: 228)
        RecipePhoto(name: SampleData.strawberryToast.photoName, height: 92, width: 104)
    }
    .padding()
}
