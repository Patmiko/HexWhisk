//
//  AuthStatusMessage.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import SwiftUI

struct AuthStatusMessage: View {
    let status: AuthStatus

    var body: some View {
        Label(status.text, systemImage: status.isError ? "exclamationmark.circle.fill" : "checkmark.circle.fill")
            .font(.footnote)
            .foregroundStyle(status.isError ? Color.red : Color.clubInk)
            .frame(maxWidth: .infinity, alignment: .leading)
            .accessibilityElement(children: .combine)
    }
}

#Preview {
    VStack {
        AuthStatusMessage(status: .error("Wrong email or password."))
        AuthStatusMessage(status: .info("We sent you a new link."))
    }
    .padding()
}
