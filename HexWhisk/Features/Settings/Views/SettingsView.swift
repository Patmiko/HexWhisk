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

    @Environment(\.profileService) private var profileService
    @Environment(\.authService) private var authService
    @Environment(SessionStore.self) private var session
    @Environment(AppRouter.self) private var router
    @Environment(\.dismiss) private var dismiss
    @State private var viewModel = SettingsViewModel()
    @State private var isConfirmingDelete = false

    var body: some View {
        NavigationStack {
            Form {
                accountSection

                Section {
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
                } header: {
                    Text("Kitchen rules")
                } footer: {
                    Text("Dietary preferences don’t filter recipes yet.")
                }
                .pickerStyle(.navigationLink)

                Section {
                    Toggle("New comments", isOn: $isNotifyingNewComments)
                    Toggle("Likes on my recipes", isOn: $isNotifyingLikes)
                    Toggle("Tonight’s obsession", isOn: $isNotifyingTonightsObsession)
                } header: {
                    Text("Notifications")
                } footer: {
                    Text("Coming soon: HexWhisk doesn’t send notifications yet.")
                }

                Section("Appearance") {
                    Toggle("Dark mode", isOn: $isDarkModeEnabled)
                }

                if session.isLoggedIn {
                    accountActions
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
            .alert("Delete your account?", isPresented: $isConfirmingDelete) {
                SecureField("Password", text: $viewModel.deletePassword)
                Button("Delete account", role: .destructive) {
                    Task {
                        if await viewModel.deleteAccount(session: session, profiles: profileService) {
                            dismiss()
                        }
                    }
                }
                Button("Cancel", role: .cancel) {
                    viewModel.deletePassword = ""
                }
            } message: {
                Text("Your recipes, comments and saved recipes will be removed. This can’t be undone. Enter your password to confirm.")
            }
            .alert(viewModel.message ?? "", isPresented: isShowingMessage) {
                Button("OK") {}
            }
        }
        .preferredColorScheme(isDarkModeEnabled ? .dark : .light)
    }

    private var isShowingMessage: Binding<Bool> {
        Binding {
            viewModel.message != nil
        } set: { isPresented in
            if !isPresented {
                viewModel.message = nil
            }
        }
    }

    /// Who you are; a login button for guests, and a retry if your profile didn't load.
    @ViewBuilder
    private var accountSection: some View {
        Section {
            if !session.isLoggedIn {
                Button("Log in or create an account") {
                    router.showLoginPrompt()
                }
                .fontWeight(.semibold)
            } else if let profile = session.profile {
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
                HStack {
                    Text("We couldn’t load your account.")
                        .foregroundStyle(Color.clubMutedInk)
                    Spacer()
                    Button("Try again") {
                        Task { await session.restore() }
                    }
                }
            }
        }
        .listRowBackground(Color.clubLavender)
    }

    @ViewBuilder
    private var accountActions: some View {
        Section {
            if let profile = session.profile {
                Toggle("Public profile", isOn: Binding {
                    viewModel.pendingIsPublic ?? profile.isPublic
                } set: { isPublic in
                    Task { await viewModel.setPublic(isPublic, session: session, profiles: profileService) }
                })
                .disabled(viewModel.pendingIsPublic != nil)
            }
            if let email = session.profile?.email {
                Button("Change password") {
                    Task { await viewModel.sendPasswordReset(to: email, auth: authService) }
                }
            }
        } header: {
            Text("Privacy & account")
        } footer: {
            Text("When off, others see only your name and photo on your profile. Your recipes stay public.")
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
            Button(viewModel.isDeleting ? "Deleting…" : "Delete account", role: .destructive) {
                isConfirmingDelete = true
            }
            .disabled(viewModel.isDeleting)
            .frame(maxWidth: .infinity)
            .fontWeight(.semibold)
        }
    }
}

#Preview {
    SettingsView()
        .environment(SessionStore.preview())
        .environment(AppRouter())
}
