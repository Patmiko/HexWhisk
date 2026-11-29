//
//  AuthHeaderView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct AuthHeaderView: View {
    let subtitle: String

    var body: some View {
        VStack(spacing: 12) {
            KamiSilhouette(size: 80)
            Text("Sweet face.\nDevilish taste.")
                .font(.largeTitle.bold())
                .foregroundStyle(Color.clubInk)
            Text(subtitle)
                .font(.subheadline)
                .foregroundStyle(Color.clubMutedInk)
        }
        .multilineTextAlignment(.center)
        .frame(maxWidth: .infinity)
    }
}

#Preview {
    AuthHeaderView(subtitle: "Make an entrance")
        .padding()
        .background(Color.clubLavender)
}
