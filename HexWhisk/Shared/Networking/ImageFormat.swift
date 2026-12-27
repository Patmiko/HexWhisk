//
//  ImageFormat.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

import Foundation

/// The image formats the server accepts, recognised from a file's first bytes,
/// so each upload is labelled with its real MIME type.
enum ImageFormat: CaseIterable {
    case jpeg
    case png
    case heic
    case gif
    case webp

    init?(sniffing data: Data) {
        let header = [UInt8](data.prefix(12))
        if header.starts(with: [0xFF, 0xD8, 0xFF]) {
            self = .jpeg
        } else if header.starts(with: [0x89, 0x50, 0x4E, 0x47]) {
            self = .png
        } else if header.starts(with: Array("GIF8".utf8)) {
            self = .gif
        } else if header.starts(with: Array("RIFF".utf8)), header.count >= 12, Array(header[8..<12]) == Array("WEBP".utf8) {
            self = .webp
        } else if header.count >= 12, Array(header[4..<8]) == Array("ftyp".utf8),
                  ["heic", "heix", "hevc", "mif1", "msf1"].contains(String(decoding: header[8..<12], as: UTF8.self)) {
            self = .heic
        } else {
            return nil
        }
    }

    var mimeType: String {
        switch self {
        case .jpeg: "image/jpeg"
        case .png: "image/png"
        case .heic: "image/heic"
        case .gif: "image/gif"
        case .webp: "image/webp"
        }
    }

    var fileExtension: String {
        switch self {
        case .jpeg: "jpg"
        case .png: "png"
        case .heic: "heic"
        case .gif: "gif"
        case .webp: "webp"
        }
    }
}
