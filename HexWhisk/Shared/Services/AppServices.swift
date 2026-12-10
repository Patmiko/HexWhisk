//
//  AppServices.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Every service the app uses, built once and handed to the views through the environment.
struct AppServices {
    let auth: any AuthService
    let recipes: any RecipeService
    let comments: any CommentService
    let profiles: any ProfileService
    let config: any ConfigService

    /// The real backend, all sharing one `APIClient`.
    static func api(client: APIClient) -> AppServices {
        AppServices(
            auth: APIAuthService(client: client),
            recipes: APIRecipeService(client: client),
            comments: APICommentService(client: client),
            profiles: APIProfileService(client: client),
            config: APIConfigService(client: client)
        )
    }

    static let sample = AppServices(
        auth: SampleAuthService(),
        recipes: SampleRecipeService(),
        comments: SampleCommentService(),
        profiles: SampleProfileService(),
        config: SampleConfigService()
    )
}
