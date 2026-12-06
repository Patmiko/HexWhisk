//
//  MeasurementSystem.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import Foundation

/// Which units ingredient amounts are shown in. Imperial uses US customary volumes.
///
/// The raw values are what `@AppStorage` saves, so they must not change.
enum MeasurementSystem: String, CaseIterable {
    case metric
    case imperial

    var title: String {
        switch self {
        case .metric: "Metric"
        case .imperial: "Imperial"
        }
    }

    /// The unit to show a mass in: g/kg for metric, oz/lb for imperial.
    func preferredMassUnit(for mass: Measurement<UnitMass>) -> UnitMass {
        switch self {
        case .metric:
            mass >= Measurement(value: 1, unit: UnitMass.kilograms) ? .kilograms : .grams
        case .imperial:
            mass >= Measurement(value: 1, unit: UnitMass.pounds) ? .pounds : .ounces
        }
    }

    /// The unit to show a volume in: ml/l for metric, US fl oz/cups for imperial.
    func preferredVolumeUnit(for volume: Measurement<UnitVolume>) -> UnitVolume {
        switch self {
        case .metric:
            volume >= Measurement(value: 1, unit: UnitVolume.liters) ? .liters : .milliliters
        case .imperial:
            volume >= Measurement(value: 1, unit: UnitVolume.cups) ? .cups : .fluidOunces
        }
    }
}
