//
//  AppStorageDefault.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

/// The starting value for each `AppStorageKey`, defined once so every screen that reads
/// a setting agrees on it before the user has changed anything.
enum AppStorageDefault {
    static let isDarkModeEnabled = false
    static let measurementUnit = MeasurementSystem.metric
    static let defaultServings = 2
    static let dietaryPreference = DietaryPreference.none
    static let isNotifyingNewComments = true
    static let isNotifyingLikes = true
    static let isNotifyingTonightsObsession = false
    static let isProfilePublic = true
}
