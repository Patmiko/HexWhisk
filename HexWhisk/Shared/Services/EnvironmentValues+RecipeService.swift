//
//  EnvironmentValues+RecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

extension EnvironmentValues {
    /// Swap this for the real backend service with `.environment(\.recipeService, …)`.
    @Entry var recipeService: any RecipeService = SampleRecipeService()
}
