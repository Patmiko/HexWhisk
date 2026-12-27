//
//  APIConfigurationTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct APIConfigurationTests {
    @Test func buildsAPIURLs() throws {
        let configuration = APIConfiguration(baseURL: try #require(URL(string: "http://localhost:3000")))

        #expect(configuration.url(for: "/recipes").absoluteString == "http://localhost:3000/recipes")
        #expect(
            configuration.url(for: "/recipes", queryItems: [URLQueryItem(name: "sort", value: "newest")]).absoluteString
                == "http://localhost:3000/recipes?sort=newest"
        )
    }

    @Test func readsTheBaseURLFromInfoPlist() {
        #expect(APIConfiguration().baseURL.absoluteString == "http://localhost:3000")
    }
}
