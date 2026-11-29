//
//  LoadState.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

enum LoadState<Value> {
    case loading
    case loaded(Value)
    case failed(String)

    var value: Value? {
        if case .loaded(let value) = self {
            return value
        }
        return nil
    }
}
