//
//  AppRouter.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 05/11/2026.
//

import Observation

@Observable
final class AppRouter {
    var selectedTab: AppTab = .discover
    var presentedOverlay: AppOverlay?
    var presentedSheet: AppSheet?
    var presentedAuthRoute: AuthRoute?
}
