//
//  ProfileViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Observation
import OSLog

@Observable
final class ProfileViewModel {
    private(set) var state: LoadState<ProfileContent> = .loading
    var section: ProfileSection = .recipes

    /// The session generation the loaded content belongs to.
    private var loadedGeneration: Int?
    /// The `SessionStore.recipesVersion` the loaded content belongs to.
    private var loadedRecipesVersion: Int?
    private let logger = Logger.app("Profile")

    /// Loads once per session and recipes version. A login or logout (a new generation) loads again from scratch;
    /// a new recipes version reloads while the current content stays on screen.
    func loadIfNeeded(
        for generation: Int,
        recipesVersion: Int,
        profiles: any ProfileService,
        recipes: any RecipeService
    ) async {
        let isNewGeneration = generation != loadedGeneration
        guard isNewGeneration || recipesVersion != loadedRecipesVersion || state.value == nil else { return }
        if isNewGeneration {
            state = .loading
            loadedGeneration = generation
        }
        loadedRecipesVersion = recipesVersion
        await load(profiles: profiles, recipes: recipes)
    }

    func load(profiles: any ProfileService, recipes: any RecipeService) async {
        do {
            async let activity = profiles.fetchActivity()
            let profile = try await profiles.fetchMine()
            let ownRecipes = try await recipes.fetchRecipes(RecipeQuery(authorID: profile.creator.id))
            state = .loaded(ProfileContent(profile: profile, recipes: ownRecipes, activity: try await activity))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading the profile failed: \(error.localizedDescription)")
            state = .failed("We couldn’t load your profile. Try again in a moment.")
        }
    }
}
