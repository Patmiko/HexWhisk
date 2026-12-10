//
//  HexWhiskApp.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 03/11/2026.
//


import SwiftUI

@main
struct HexWhiskApp: App {
    @AppStorage(AppStorageKey.isDarkModeEnabled) private var isDarkModeEnabled = AppStorageDefault.isDarkModeEnabled

    private let services = AppServices.api(client: APIClient())

    var body: some Scene {
        WindowGroup {
            RootTabView()
                .services(services)
                .preferredColorScheme(isDarkModeEnabled ? .dark : .light)
        }
    }
}
