//
//  APIConfigService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

struct APIConfigService: ConfigService {
    let client: APIClient

    func fetchUploadLimits() async throws -> UploadLimits {
        try await client.send(APIRequest(path: "/config/upload-limits", sendsAccessToken: false))
    }
}
