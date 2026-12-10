//
//  CreatorAvatar.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct CreatorAvatar: View {
    let creator: Creator
    let size: CGFloat

    var body: some View {
        RemoteImage(url: creator.avatarURL, placeholderSymbol: "person.fill")
            .frame(width: size, height: size)
            .clipShape(.circle)
            .accessibilityHidden(true)
    }
}

#Preview {
    CreatorAvatar(creator: SampleData.mika, size: 64)
}
