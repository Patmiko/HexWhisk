//
//  EnvironmentValues+RecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//


import SwiftUI

extension EnvironmentValues {
    // Previews and tests get the sample services; `HexWhiskApp` swaps in the API ones with `.services(_:)`.
    @Entry var authService: any AuthService = SampleAuthService()
    @Entry var recipeService: any RecipeService = SampleRecipeService()
    @Entry var commentService: any CommentService = SampleCommentService()
    @Entry var profileService: any ProfileService = SampleProfileService()
    @Entry var configService: any ConfigService = SampleConfigService()
}
