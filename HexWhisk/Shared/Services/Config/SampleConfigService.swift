//
//  SampleConfigService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

struct SampleConfigService: ConfigService {
    func fetchUploadLimits() async throws -> UploadLimits {
        .fallback
    }
}
