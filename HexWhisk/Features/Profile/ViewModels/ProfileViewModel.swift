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

    func load(using service: any RecipeService) async {
        guard state.value == nil else { return }
        do {
            async let profile = service.fetchCurrentProfile()
            async let recipes = service.fetchRecipes()
            async let activity = service.fetchActivity()

            let loadedProfile = try await profile
            let ownRecipes = try await recipes.filter { $0.creator.id == loadedProfile.creator.id }
            state = .loaded(ProfileContent(profile: loadedProfile, recipes: ownRecipes, activity: try await activity))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading the profile failed: \(error.localizedDescription)")
            state = .failed("We couldn’t load your profile. Try again in a moment.")
        }
    }
}
