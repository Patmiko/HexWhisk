//
//  LossyArray.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 10/12/2026.
//

/// Decodes an array but skips elements that fail, so one tag the app doesn't know yet
/// can't break loading a whole recipe.
struct LossyArray<Element: Decodable>: Decodable {
    let elements: [Element]

    init(from decoder: any Decoder) throws {
        var container = try decoder.unkeyedContainer()
        var elements: [Element] = []
        while !container.isAtEnd {
            if let element = try? container.decode(Element.self) {
                elements.append(element)
            } else {
                _ = try? container.decode(SkippedElement.self)
            }
        }
        self.elements = elements
    }

    /// Reads nothing, so it decodes from any value and moves the container past an element that couldn't be read.
    private struct SkippedElement: Decodable {
        init(from decoder: any Decoder) {}
    }
}
