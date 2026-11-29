//
//  AuthCard.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct AuthCard<Content: View>: View {
    @ViewBuilder let content: Content

    var body: some View {
        VStack(spacing: 14) {
            content
        }
        .padding(18)
        .background(Color.clubCard, in: .rect(cornerRadius: 24))
    }
}

#Preview {
    AuthCard {
        Text("Content")
    }
    .padding()
    .background(Color.clubLavender)
}
