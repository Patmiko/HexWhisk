//
//  APIRequest.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// One call to the backend, described without any networking: `APIClient` turns it into a `URLRequest`.
struct APIRequest {
    enum Body {
        case none
        case json(Data)
        case multipart(MultipartFormBody)
    }

    var method: HTTPMethod = .get
    let path: String
    var queryItems: [URLQueryItem] = []
    var body: Body = .none
    /// Sends the access token when there is one. Off for sign-in calls, which never need it.
    var sendsAccessToken = true

    /// A request with a JSON body.
    static func json(
        _ method: HTTPMethod,
        _ path: String,
        body: some Encodable,
        sendsAccessToken: Bool = true
    ) throws -> APIRequest {
        APIRequest(
            method: method,
            path: path,
            body: .json(try JSONEncoder().encode(body)),
            sendsAccessToken: sendsAccessToken
        )
    }
}
