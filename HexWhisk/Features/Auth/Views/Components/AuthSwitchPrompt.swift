//
//  AuthSwitchPrompt.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct AuthSwitchPrompt: View {
    let question: String
    let actionTitle: String
    let action: () -> Void

    var body: some View {
        HStack(spacing: 8) {
            Text(question)
                .foregroundStyle(Color.clubMutedInk)
            Button(actionTitle, action: action)
        }
        .font(.subheadline)
    }
}

#Preview {
    AuthSwitchPrompt(question: "New to the coven?", actionTitle: "Create account") {}
}
