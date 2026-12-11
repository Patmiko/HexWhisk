//
//  UserDefaults+AppSettings.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

import Foundation

/// Typed access to settings for code that can't use `@AppStorage`, e.g. a view's `init`.
/// Uses the same keys and defaults as `@AppStorage`, so both always agree.
extension UserDefaults {
    var measurementSystem: MeasurementSystem {
        string(forKey: AppStorageKey.measurementUnit)
            .flatMap(MeasurementSystem.init(rawValue:))
            ?? AppStorageDefault.measurementUnit
    }

    var defaultServings: Int {
        object(forKey: AppStorageKey.defaultServings) as? Int ?? AppStorageDefault.defaultServings
    }
}
