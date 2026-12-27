//
//  View+Services.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import SwiftUI

extension View {
    /// Puts every service into the environment for this view and everything inside it.
    func services(_ services: AppServices) -> some View {
        environment(\.authService, services.auth)
            .environment(\.recipeService, services.recipes)
            .environment(\.commentService, services.comments)
            .environment(\.profileService, services.profiles)
            .environment(\.configService, services.config)
    }
}
