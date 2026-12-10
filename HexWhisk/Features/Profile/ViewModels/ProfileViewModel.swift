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

    private let logger = Logger.app("Profile")

    func load(profiles: any ProfileService, recipes: any RecipeService) async {
        guard state.value == nil else { return }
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
