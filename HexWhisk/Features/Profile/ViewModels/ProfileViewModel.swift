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
    private let logger = Logger.app("Profile")

    /// Loads once per session; a login or logout (a new generation) loads again from scratch.
    func loadIfNeeded(for generation: Int, profiles: any ProfileService, recipes: any RecipeService) async {
        guard generation != loadedGeneration || state.value == nil else { return }
        if generation != loadedGeneration {
            state = .loading
            loadedGeneration = generation
        }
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
