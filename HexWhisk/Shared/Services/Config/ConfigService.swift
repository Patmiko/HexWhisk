//
//  ConfigService.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Settings the server decides (`/config/*`).
protocol ConfigService: Sendable {
    func fetchUploadLimits() async throws -> UploadLimits
}
