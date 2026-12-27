//
//  ProfileViewModelTests.swift
//  HexWhiskTests
//

import Testing
@testable import HexWhisk

@MainActor
struct ProfileViewModelTests {
    /// What the profile screen looked like each time it fetched your profile.
    @MainActor
    private final class LoadLog {
        var wasShowingSpinner: [Bool] = []
    }

    private func makeViewModel() -> (ProfileViewModel, ObservedProfileService, LoadLog) {
        let viewModel = ProfileViewModel()
        let log = LoadLog()
        let service = ObservedProfileService {
            if case .loading = viewModel.state {
                log.wasShowingSpinner.append(true)
            } else {
                log.wasShowingSpinner.append(false)
            }
        }
        return (viewModel, service, log)
    }

    @Test func sameVersionsDoNotLoadAgain() async {
        let (viewModel, profiles, log) = makeViewModel()

        await viewModel.loadIfNeeded(for: 1, recipesVersion: 0, profiles: profiles, recipes: SampleRecipeService())
        await viewModel.loadIfNeeded(for: 1, recipesVersion: 0, profiles: profiles, recipes: SampleRecipeService())

        #expect(log.wasShowingSpinner.count == 1)
    }

    @Test func newRecipesVersionReloadsWithoutTheSpinner() async {
        let (viewModel, profiles, log) = makeViewModel()

        await viewModel.loadIfNeeded(for: 1, recipesVersion: 0, profiles: profiles, recipes: SampleRecipeService())
        await viewModel.loadIfNeeded(for: 1, recipesVersion: 1, profiles: profiles, recipes: SampleRecipeService())

        // The second load happens while the old content is still on screen.
        #expect(log.wasShowingSpinner == [true, false])
        #expect(viewModel.state.value != nil)
    }

    @Test func newGenerationStartsFromTheSpinner() async {
        let (viewModel, profiles, log) = makeViewModel()

        await viewModel.loadIfNeeded(for: 1, recipesVersion: 0, profiles: profiles, recipes: SampleRecipeService())
        await viewModel.loadIfNeeded(for: 2, recipesVersion: 0, profiles: profiles, recipes: SampleRecipeService())

        #expect(log.wasShowingSpinner == [true, true])
    }
}
