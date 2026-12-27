//
//  Fixture.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

/// Real API responses saved in `Fixtures/`, decoded the way `APIClient` decodes them.
enum Fixture {
    static func decode<Value: Decodable>(_ name: String, as type: Value.Type = Value.self) throws -> Value {
        let url = try #require(Bundle(for: BundleToken.self).url(forResource: name, withExtension: "json"))
        return try decode(Data(contentsOf: url), as: type)
    }

    static func decode<Value: Decodable>(_ data: Data, as type: Value.Type = Value.self) throws -> Value {
        let mediaBaseURL = try #require(URL(string: "http://localhost:3000"))
        return try JSONDecoder.api(mediaBaseURL: mediaBaseURL).decode(Value.self, from: data)
    }

    static func decode<Value: Decodable>(json: String, as type: Value.Type = Value.self) throws -> Value {
        try decode(Data(json.utf8), as: type)
    }

    private final class BundleToken {}
}
