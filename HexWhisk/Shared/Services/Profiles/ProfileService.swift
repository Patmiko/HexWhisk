//
//  ProfileService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Profiles, activity and following (`/profiles/*`).
protocol ProfileService: Sendable {
    func fetchMine() async throws -> CreatorProfile
    func fetchProfile(handle: String) async throws -> CreatorProfile
    func updateMine(_ update: ProfileUpdate) async throws -> CreatorProfile
    func removeAvatar() async throws -> CreatorProfile
    func fetchActivity() async throws -> [ProfileActivity]
    func setFollowing(_ isFollowing: Bool, handle: String) async throws -> FollowState
    /// Deletes the account and everything it posted. The server asks for the password again.
    func deleteAccount(password: String) async throws
}
