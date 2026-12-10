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
    @Test func buildsAPIAndMediaURLs() throws {
        let configuration = APIConfiguration(baseURL: try #require(URL(string: "http://localhost:3000")))

        #expect(configuration.url(for: "/recipes").absoluteString == "http://localhost:3000/recipes")
        #expect(
            configuration.url(for: "/recipes", queryItems: [URLQueryItem(name: "sort", value: "newest")]).absoluteString
                == "http://localhost:3000/recipes?sort=newest"
        )
        #expect(configuration.mediaURL("/media/recipes/a.jpg")?.absoluteString == "http://localhost:3000/media/recipes/a.jpg")
        #expect(configuration.mediaURL("https://cdn.test/a.jpg")?.absoluteString == "https://cdn.test/a.jpg")
        #expect(configuration.mediaURL(nil) == nil)
        #expect(configuration.mediaURL("") == nil)
    }

    @Test func readsTheBaseURLFromInfoPlist() {
        #expect(APIConfiguration().baseURL.absoluteString == "http://localhost:3000")
    }
}
