//
//  LoginPromptOverlay.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct LoginPromptOverlay: View {
    @Environment(AppRouter.self) private var router

    var body: some View {
        DimmedOverlay {
            router.presentedOverlay = nil
        } content: {
            LoginPromptPanel()
        }
    }
}

#Preview {
    LoginPromptOverlay()
        .environment(AppRouter())
}
