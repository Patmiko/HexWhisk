//
//  MeasurementUnit.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

enum MeasurementUnit: String, CaseIterable {
    case metric
    case imperial

    var title: String {
        switch self {
        case .metric: "Metric"
        case .imperial: "Imperial"
        }
    }
}
