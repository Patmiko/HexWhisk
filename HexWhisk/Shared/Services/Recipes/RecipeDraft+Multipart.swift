//
//  RecipeDraft+Multipart.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

extension RecipeDraft {
    /// The `multipart/form-data` body `POST /recipes` expects: plain fields, lists as JSON strings,
    /// and the photo as a `media` file.
    func multipartForm() throws -> MultipartFormBody {
        var form = MultipartFormBody()
        form.addField("title", value: title)
        form.addField("servings", value: String(servings))
        form.addField("cookTimeMinutes", value: String(cookTimeMinutes))
        form.addField("tags", value: tags.map(\.rawValue).joined(separator: ","))
        form.addField("ingredients", value: try Self.jsonString(ingredients))
        form.addField("steps", value: try Self.jsonString(steps))
        form.addField("calories", value: String(nutritionPerServing.calories))
        form.addField("proteinGrams", value: String(nutritionPerServing.proteinGrams))
        form.addField("carbsGrams", value: String(nutritionPerServing.carbsGrams))
        form.addField("fatGrams", value: String(nutritionPerServing.fatGrams))
        if let photoData, let format = ImageFormat(sniffing: photoData) {
            form.addData(photoData, name: "media", filename: "photo.\(format.fileExtension)", mimeType: format.mimeType)
        }
        return form
    }

    private static func jsonString(_ value: some Encodable) throws -> String {
        String(decoding: try JSONEncoder().encode(value), as: UTF8.self)
    }
}
