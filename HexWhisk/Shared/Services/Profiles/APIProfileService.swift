//
//  APIProfileService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

struct APIProfileService: ProfileService {
    let client: APIClient

    func fetchMine() async throws -> CreatorProfile {
        try await client.send(APIRequest(path: "/profiles/me"))
    }

    func fetchProfile(handle: String) async throws -> CreatorProfile {
        try await client.send(APIRequest(path: "/profiles/\(handle)"))
    }

    func updateMine(_ update: ProfileUpdate) async throws -> CreatorProfile {
        try await client.send(APIRequest.json(.patch, "/profiles/me", body: update))
    }

    func removeAvatar() async throws -> CreatorProfile {
        try await client.send(APIRequest(method: .delete, path: "/profiles/me/avatar"))
    }

    func fetchActivity() async throws -> [ProfileActivity] {
        try await client.send(APIRequest(path: "/profiles/me/activity"))
    }

    func setFollowing(_ isFollowing: Bool, handle: String) async throws -> FollowState {
        try await client.send(APIRequest(method: isFollowing ? .post : .delete, path: "/profiles/\(handle)/follow"))
    }

    func deleteAccount(password: String) async throws {
        try await client.send(APIRequest.json(.delete, "/profiles/me", body: PasswordConfirmation(password: password)))
    }

    private struct PasswordConfirmation: Encodable {
        let password: String
    }
}
