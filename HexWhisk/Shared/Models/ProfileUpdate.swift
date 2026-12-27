//
//  ProfileUpdate.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Changes to your own profile. `nil` fields are left as they are.
struct ProfileUpdate: Encodable, Hashable {
    var name: String?
    var handle: String?
    var bio: String?
    var location: String?
    var isPublic: Bool?
}
