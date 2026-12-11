//
//  APIRecipeService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

struct APIRecipeService: RecipeService {
    let client: APIClient

    func fetchRecipes(_ query: RecipeQuery) async throws -> [Recipe] {
        try await client.send(APIRequest(path: "/recipes", queryItems: query.queryItems))
    }

    func fetchRecipe(id: Recipe.ID) async throws -> Recipe {
        try await client.send(APIRequest(path: "/recipes/\(id)"))
    }

    func fetchSaved() async throws -> [Recipe] {
        try await client.send(APIRequest(path: "/recipes/saved"))
    }

    func setLiked(_ isLiked: Bool, recipeID: Recipe.ID) async throws -> LikeState {
        try await client.send(APIRequest(method: isLiked ? .post : .delete, path: "/recipes/\(recipeID)/like"))
    }

    func setSaved(_ isSaved: Bool, recipeID: Recipe.ID) async throws -> Bool {
        let response: SaveState = try await client.send(
            APIRequest(method: isSaved ? .post : .delete, path: "/recipes/\(recipeID)/save")
        )
        return response.isSaved
    }

    func shareRecipe(_ draft: RecipeDraft) async throws -> Recipe {
        try await client.send(APIRequest(method: .post, path: "/recipes", body: .multipart(try draft.multipartForm())))
    }

    func addMedia(_ media: DraftMedia, to recipeID: Recipe.ID) async throws -> Recipe {
        var form = MultipartFormBody()
        if let videoURL = media.videoURL {
            form.addFile(at: videoURL, name: "file", filename: media.filename, mimeType: media.mimeType)
            form.addData(media.imageData, name: "thumbnail", filename: "thumbnail.jpg", mimeType: "image/jpeg")
        } else {
            form.addData(media.imageData, name: "file", filename: media.filename, mimeType: media.mimeType)
        }
        return try await client.send(APIRequest(method: .post, path: "/recipes/\(recipeID)/media", body: .multipart(form)))
    }

    func reorderMedia(_ mediaIDs: [RecipeMedia.ID], recipeID: Recipe.ID) async throws -> Recipe {
        try await client.send(APIRequest.json(.patch, "/recipes/\(recipeID)/media", body: MediaOrder(mediaIds: mediaIDs)))
    }

    func deleteRecipe(id: Recipe.ID) async throws {
        try await client.send(APIRequest(method: .delete, path: "/recipes/\(id)"))
    }

    private struct SaveState: Decodable {
        let isSaved: Bool
    }

    private struct MediaOrder: Encodable {
        let mediaIds: [RecipeMedia.ID]
    }
}
