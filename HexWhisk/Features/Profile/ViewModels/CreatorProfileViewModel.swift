//
//  CreatorProfileViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import Observation
import OSLog

@Observable
final class CreatorProfileViewModel {
    let creator: Creator
    private(set) var state: LoadState<CreatorProfileContent> = .loading

    private let logger = Logger.app("CreatorProfile")

    init(creator: Creator) {
        self.creator = creator
    }

    /// Loads the profile, then the cook's recipes, but only when the profile is public.
    func load(profiles: any ProfileService, recipes: any RecipeService) async {
        do {
            let profile = try await profiles.fetchProfile(handle: creator.handle)
            if profile.isHidden {
                state = .loaded(.hidden(profile))
            } else {
                let cookRecipes = try await recipes.fetchRecipes(RecipeQuery(authorID: creator.id))
                state = .loaded(.visible(profile, recipes: cookRecipes))
            }
        } catch is CancellationError {
            return
        } catch APIError.notFound {
            state = .failed("This cook isn’t here anymore. They may have changed their handle.")
        } catch {
            logger.error("Loading a cook's profile failed: \(error.localizedDescription)")
            state = .failed("We couldn’t load this cook. Try again in a moment.")
        }
    }

    /// Shows the new Follow state at once, then takes the server's follower count, or undoes the
    /// change if the call fails. A `403` means the profile went private meanwhile, so it reloads.
    ///
    /// Takes the wanted state rather than toggling, because a guest's tap runs only after login,
    /// when the profile may already have reloaded with "following".
    func setFollowing(_ shouldFollow: Bool, profiles: any ProfileService, recipes: any RecipeService) async {
        guard case .visible(let original, let cookRecipes) = state.value else { return }
        guard original.isFollowing != shouldFollow else { return }
        var updated = original
        updated.isFollowing = shouldFollow
        updated.followerCount = (original.followerCount ?? 0) + (shouldFollow ? 1 : -1)
        state = .loaded(.visible(updated, recipes: cookRecipes))
        do {
            let result = try await profiles.setFollowing(shouldFollow, handle: creator.handle)
            updated.isFollowing = result.isFollowing
            updated.followerCount = result.followerCount
            state = .loaded(.visible(updated, recipes: cookRecipes))
        } catch APIError.forbidden {
            await load(profiles: profiles, recipes: recipes)
        } catch {
            logger.error("Following a cook failed: \(error.localizedDescription)")
            state = .loaded(.visible(original, recipes: cookRecipes))
        }
    }
}
