//
//  ObservedProfileService.swift
//  HexWhiskTests
//

@testable import HexWhisk

/// Runs `duringFetchMine` every time your own profile is fetched, so a test can count loads
/// and look at the screen state while one is in flight. Everything else is `SampleProfileService`.
struct ObservedProfileService: ProfileService {
    let duringFetchMine: @MainActor @Sendable () -> Void
    private let base = SampleProfileService()

    init(duringFetchMine: @escaping @MainActor @Sendable () -> Void) {
        self.duringFetchMine = duringFetchMine
    }

    func fetchMine() async throws -> CreatorProfile {
        await duringFetchMine()
        return try await base.fetchMine()
    }

    func fetchProfile(handle: String) async throws -> CreatorProfile { try await base.fetchProfile(handle: handle) }
    func updateMine(_ update: ProfileUpdate) async throws -> CreatorProfile { try await base.updateMine(update) }
    func removeAvatar() async throws -> CreatorProfile { try await base.removeAvatar() }
    func fetchActivity() async throws -> [ProfileActivity] { try await base.fetchActivity() }
    func setFollowing(_ isFollowing: Bool, handle: String) async throws -> FollowState {
        try await base.setFollowing(isFollowing, handle: handle)
    }
    func deleteAccount(password: String) async throws { try await base.deleteAccount(password: password) }
}
