//
//  RecipeDraftMultipartTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

@MainActor
struct RecipeDraftMultipartTests {
    private func draft(photos: [DraftMedia]) -> RecipeDraft {
        RecipeDraft(
            title: "Toast",
            photos: photos,
            servings: 2,
            cookTimeMinutes: 10,
            difficulty: .medium,
            tags: [.sweet, .quick],
            ingredients: [Ingredient(amount: 2, unit: .pieces, name: "eggs")],
            steps: ["Toast it.", "Eat it."],
            nutritionPerServing: Nutrition(calories: 300, proteinGrams: 10, carbsGrams: 40, fatGrams: 9)
        )
    }

    @Test func sendsListsAsJSONAndThePhotosWithTheirTypes() throws {
        let png = Data([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
        let photo = DraftMedia(kind: .image, imageData: png, videoURL: nil, mimeType: "image/png", filename: "photo.png")
        let heic = DraftMedia(kind: .image, imageData: png, videoURL: nil, mimeType: "image/heic", filename: "photo.heic")

        let form = try draft(photos: [photo, heic]).multipartForm()

        var fields: [String: String] = [:]
        var files: [(name: String, mimeType: String)] = []
        for part in form.parts {
            switch part {
            case .field(let name, let value): fields[name] = value
            case .data(let name, _, let mimeType, _), .file(let name, _, let mimeType, _): files.append((name, mimeType))
            }
        }
        #expect(fields["tags"] == "sweet,quick")
        let ingredientsJSON = try #require(fields["ingredients"])
        #expect(try JSONDecoder().decode([Ingredient].self, from: Data(ingredientsJSON.utf8)) == [Ingredient(amount: 2, unit: .pieces, name: "eggs")])
        #expect(ingredientsJSON.contains(#""unit":null"#))
        #expect(fields["steps"] == #"["Toast it.","Eat it."]"#)
        #expect(fields["calories"] == "300")
        #expect(fields["difficulty"] == "medium")
        #expect(files.map(\.name) == ["media", "media"])
        #expect(files.map(\.mimeType) == ["image/png", "image/heic"])
    }

    @Test(arguments: [
        ([0xFF, 0xD8, 0xFF, 0xE0] as [UInt8], ImageFormat.jpeg),
        (Array("GIF89a".utf8), .gif),
        (Array("RIFF\u{0}\u{0}\u{0}\u{0}WEBP".utf8), .webp),
        ([0, 0, 0, 0x18] + Array("ftypheic".utf8), .heic),
    ])
    func recognisesImageFormats(bytes: [UInt8], format: ImageFormat) {
        #expect(ImageFormat(sniffing: Data(bytes)) == format)
    }
}
