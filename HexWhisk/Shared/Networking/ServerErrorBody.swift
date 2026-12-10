//
//  ServerErrorBody.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// The error body NestJS sends: `{ "statusCode": 400, "message": "…" or ["…", "…"] }`.
struct ServerErrorBody: Decodable {
    let message: String?

    private enum CodingKeys: String, CodingKey {
        case message
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        if let messages = try? container.decode([String].self, forKey: .message) {
            message = messages.joined(separator: "\n")
        } else {
            message = try? container.decode(String.self, forKey: .message)
        }
    }
}
