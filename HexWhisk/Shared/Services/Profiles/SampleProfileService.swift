//
//  SampleProfileService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Answers from `SampleData`, for previews and tests.
struct SampleProfileService: ProfileService {
    private let delay: Duration = .milliseconds(300)

    func fetchMine() async throws -> CreatorProfile {
        try await Task.sleep(for: delay)
        return SampleData.mikaProfile
    }

    func fetchProfile(handle: String) async throws -> CreatorProfile {
        try await Task.sleep(for: delay)
        guard let creator = [SampleData.mika, SampleData.jules, SampleData.luna].first(where: { $0.handle == handle }) else {
            throw APIError.notFound
        }
        if creator == SampleData.mika {
            return SampleData.mikaProfile
        }
        return CreatorProfile(creator: creator, recipeCount: 3, followerCount: 42, followingCount: 7, isFollowing: false)
    }

    func updateMine(_ update: ProfileUpdate) async throws -> CreatorProfile {
        try await fetchMine()
    }

    func removeAvatar() async throws -> CreatorProfile {
        try await fetchMine()
    }

    func fetchActivity() async throws -> [ProfileActivity] {
        try await Task.sleep(for: delay)
        return SampleData.activity
    }

    func setFollowing(_ isFollowing: Bool, handle: String) async throws -> FollowState {
        try await Task.sleep(for: delay)
        return FollowState(isFollowing: isFollowing, followerCount: isFollowing ? 43 : 42)
    }

    func deleteAccount(password: String) async throws {
        try await Task.sleep(for: delay)
    }
}
