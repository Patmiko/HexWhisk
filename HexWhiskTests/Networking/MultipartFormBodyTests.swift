//
//  MultipartFormBodyTests.swift
//  HexWhiskTests
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation
import Testing
@testable import HexWhisk

struct MultipartFormBodyTests {
    @Test func writesFieldsDataAndFiles() async throws {
        let source = URL.temporaryDirectory.appending(path: "multipart-source-\(UUID().uuidString).txt")
        try Data("file bytes".utf8).write(to: source)
        defer { try? FileManager.default.removeItem(at: source) }

        var form = MultipartFormBody(boundary: "B")
        form.addField("title", value: "Miso noodles")
        form.addData(Data("png".utf8), name: "media", filename: "cover.png", mimeType: "image/png")
        form.addFile(at: source, name: "media", filename: "clip.mov", mimeType: "video/quicktime")

        let file = try await form.writeToTemporaryFile()
        defer { try? FileManager.default.removeItem(at: file) }
        let body = try String(decoding: Data(contentsOf: file), as: UTF8.self)

        let expected = "--B\r\n"
            + "Content-Disposition: form-data; name=\"title\"\r\n\r\n"
            + "Miso noodles\r\n"
            + "--B\r\n"
            + "Content-Disposition: form-data; name=\"media\"; filename=\"cover.png\"\r\n"
            + "Content-Type: image/png\r\n\r\n"
            + "png\r\n"
            + "--B\r\n"
            + "Content-Disposition: form-data; name=\"media\"; filename=\"clip.mov\"\r\n"
            + "Content-Type: video/quicktime\r\n\r\n"
            + "file bytes\r\n"
            + "--B--\r\n"
        #expect(body == expected)
        #expect(form.contentType == "multipart/form-data; boundary=B")
    }
}
