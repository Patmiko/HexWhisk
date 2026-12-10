//
//  MultipartFormBody.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// A `multipart/form-data` body: text fields plus files.
///
/// It is written to a temporary file and uploaded from there, so a 200 MB video is copied in small
/// chunks instead of being held in memory.
nonisolated struct MultipartFormBody: Sendable {
    nonisolated enum Part: Sendable {
        case field(name: String, value: String)
        case data(name: String, filename: String, mimeType: String, data: Data)
        case file(name: String, filename: String, mimeType: String, url: URL)
    }

    let boundary: String
    private(set) var parts: [Part] = []

    init(boundary: String = "HexWhisk-\(UUID().uuidString)") {
        self.boundary = boundary
    }

    var contentType: String {
        "multipart/form-data; boundary=\(boundary)"
    }

    mutating func addField(_ name: String, value: String) {
        parts.append(.field(name: name, value: value))
    }

    mutating func addData(_ data: Data, name: String, filename: String, mimeType: String) {
        parts.append(.data(name: name, filename: filename, mimeType: mimeType, data: data))
    }

    mutating func addFile(at url: URL, name: String, filename: String, mimeType: String) {
        parts.append(.file(name: name, filename: filename, mimeType: mimeType, url: url))
    }

    /// Writes the body to a new temporary file off the main actor. The caller deletes the file after uploading.
    @concurrent
    func writeToTemporaryFile() async throws -> URL {
        let destination = URL.temporaryDirectory.appending(path: "upload-\(UUID().uuidString)")
        guard FileManager.default.createFile(atPath: destination.path(), contents: nil) else {
            throw CocoaError(.fileWriteUnknown)
        }
        let output = try FileHandle(forWritingTo: destination)
        do {
            try write(to: output)
            try output.close()
        } catch {
            try? output.close()
            try? FileManager.default.removeItem(at: destination)
            throw error
        }
        return destination
    }

    private func write(to output: FileHandle) throws {
        for part in parts {
            try Task.checkCancellation()
            try output.write(contentsOf: Data("--\(boundary)\r\n".utf8))
            switch part {
            case .field(let name, let value):
                try output.write(contentsOf: Data("Content-Disposition: form-data; name=\"\(name)\"\r\n\r\n".utf8))
                try output.write(contentsOf: Data(value.utf8))
            case .data(let name, let filename, let mimeType, let data):
                try output.write(contentsOf: Self.fileHeader(name: name, filename: filename, mimeType: mimeType))
                try output.write(contentsOf: data)
            case .file(let name, let filename, let mimeType, let url):
                try output.write(contentsOf: Self.fileHeader(name: name, filename: filename, mimeType: mimeType))
                try Self.copy(from: url, to: output)
            }
            try output.write(contentsOf: Data("\r\n".utf8))
        }
        try output.write(contentsOf: Data("--\(boundary)--\r\n".utf8))
    }

    private static func fileHeader(name: String, filename: String, mimeType: String) -> Data {
        let header = "Content-Disposition: form-data; name=\"\(name)\"; filename=\"\(filename)\"\r\n"
            + "Content-Type: \(mimeType)\r\n\r\n"
        return Data(header.utf8)
    }

    private static let chunkSize = 1_048_576

    private static func copy(from url: URL, to output: FileHandle) throws {
        let input = try FileHandle(forReadingFrom: url)
        defer { try? input.close() }
        while let chunk = try input.read(upToCount: chunkSize), !chunk.isEmpty {
            try Task.checkCancellation()
            try output.write(contentsOf: chunk)
        }
    }
}
