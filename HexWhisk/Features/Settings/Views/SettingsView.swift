//
//  SettingsView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct SettingsView: View {
    @AppStorage(AppStorageKey.isDarkModeEnabled) private var isDarkModeEnabled = AppStorageDefault.isDarkModeEnabled
    @AppStorage(AppStorageKey.measurementUnit) private var measurementUnit = AppStorageDefault.measurementUnit
    @AppStorage(AppStorageKey.defaultServings) private var defaultServings = AppStorageDefault.defaultServings
    @AppStorage(AppStorageKey.dietaryPreference) private var dietaryPreference = AppStorageDefault.dietaryPreference
    @AppStorage(AppStorageKey.isNotifyingNewComments) private var isNotifyingNewComments = AppStorageDefault.isNotifyingNewComments
    @AppStorage(AppStorageKey.isNotifyingLikes) private var isNotifyingLikes = AppStorageDefault.isNotifyingLikes
    @AppStorage(AppStorageKey.isNotifyingTonightsObsession) private var isNotifyingTonightsObsession = AppStorageDefault.isNotifyingTonightsObsession
    @AppStorage(AppStorageKey.isProfilePublic) private var isProfilePublic = AppStorageDefault.isProfilePublic

    @Environment(\.profileService) private var profileService
    @Environment(SessionStore.self) private var session
    @Environment(\.dismiss) private var dismiss
    @State private var profile: CreatorProfile?
    @State private var isConfirmingDelete = false

    var body: some View {
        NavigationStack {
            Form {
                accountSection

                Section("Kitchen rules") {
                    Picker("Units", selection: $measurementUnit) {
                        ForEach(MeasurementSystem.allCases, id: \.self) { unit in
                            Text(unit.title)
                        }
                    }
                    Picker("Default servings", selection: $defaultServings) {
                        ForEach(1...8, id: \.self) { count in
                            Text("\(count)")
                        }
                    }
                    Picker("Dietary preferences", selection: $dietaryPreference) {
                        ForEach(DietaryPreference.allCases, id: \.self) { preference in
                            Text(preference.title)
                        }
                    }
                }
                .pickerStyle(.navigationLink)

                Section("Notifications") {
                    Toggle("New comments", isOn: $isNotifyingNewComments)
                    Toggle("Likes on my recipes", isOn: $isNotifyingLikes)
                    Toggle("Tonight’s obsession", isOn: $isNotifyingTonightsObsession)
                }

                Section("Appearance") {
                    Toggle("Dark mode", isOn: $isDarkModeEnabled)
                }

                Section("Privacy & account") {
                    Toggle("Public profile", isOn: $isProfilePublic)
                    NavigationLink("Change password") {
                        ResetPasswordView()
                    }
                }

                Section {
                    Button("Log out") {
                        session.logout()
                        dismiss()
                    }
                    .frame(maxWidth: .infinity)
                    .fontWeight(.semibold)
                    .listRowBackground(Color.clubBlush)
                }

                Section {
                    Button("Delete account", role: .destructive) {
                        isConfirmingDelete = true
                    }
                    .frame(maxWidth: .infinity)
                    .fontWeight(.semibold)
                }
            }
            .tint(.accentColor)
            .scrollContentBackground(.hidden)
            .background(Color.clubBackground.ignoresSafeArea())
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) {
                        dismiss()
                    }
                }
            }
            .confirmationDialog("Delete your account?", isPresented: $isConfirmingDelete, titleVisibility: .visible) {
                Button("Delete account", role: .destructive) {
                    dismiss()
                }
            } message: {
                Text("Your recipes, comments and saved recipes will be removed. This can’t be undone.")
            }
            .task {
                profile = try? await profileService.fetchMine()
            }
        }
        .preferredColorScheme(isDarkModeEnabled ? .dark : .light)
    }

    @ViewBuilder
    private var accountSection: some View {
        Section {
            if let profile {
                HStack(spacing: 12) {
                    CreatorAvatar(creator: profile.creator, size: 48)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(profile.creator.name)
                            .font(.title3.bold())
                            .foregroundStyle(Color.clubInk)
                        Text(profile.email ?? "@\(profile.creator.handle)")
                            .font(.footnote)
                            .foregroundStyle(Color.clubMutedInk)
                    }
                }
                .padding(.vertical, 4)
            } else {
                ProgressView()
                    .frame(maxWidth: .infinity)
            }
        }
        .listRowBackground(Color.clubLavender)
    }
}

#Preview {
    SettingsView()
        .environment(SessionStore.preview())
}
