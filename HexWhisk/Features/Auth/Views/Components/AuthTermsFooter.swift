//
//  AuthTermsFooter.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct AuthTermsFooter: View {
    var body: some View {
        Text("By continuing, you agree to our Terms\nand Privacy Policy. Mischief, not spam.")
            .font(.footnote)
            .foregroundStyle(Color.clubMutedInk)
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
    }
}

#Preview {
    AuthTermsFooter()
}
