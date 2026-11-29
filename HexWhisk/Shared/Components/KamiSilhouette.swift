//
//  KamiSilhouette.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct KamiSilhouette: View {
    let size: CGFloat

    var body: some View {
        ZStack(alignment: .topLeading) {
            Image(.jesterSilhouette)
                .resizable()
                .renderingMode(.template)
                .foregroundStyle(Color.clubInk)
                .frame(width: size, height: size)

            // The face matches the panel behind it, so it reads as a cutout in both appearances.
            Capsule()
                .fill(Color.clubLavender)
                .frame(width: size * 0.52, height: size * 0.29)
                .overlay {
                    Text("• ω •")
                        .font(.system(size: size * 0.16))
                        .foregroundStyle(Color.clubInk)
                        .fixedSize()
                }
                .offset(x: size * 0.24, y: size * 0.52)

            Image(.jesterSkull)
                .resizable()
                .frame(width: size * 0.24, height: size * 0.24)
                .offset(x: size * 0.38, y: size * 0.30)
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

#Preview {
    HStack(spacing: 24) {
        KamiSilhouette(size: 48)
        KamiSilhouette(size: 80)
    }
    .padding()
    .background(Color.clubLavender)
}
