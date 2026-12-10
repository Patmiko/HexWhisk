//
//  ProfileHeaderCard.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct ProfileHeaderCard: View {
    let profile: CreatorProfile
    let onEdit: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 12) {
                CreatorAvatar(creator: profile.creator, size: 64)
                VStack(alignment: .leading, spacing: 3) {
                    Text(profile.creator.name)
                        .font(.title2.bold())
                        .foregroundStyle(Color.clubInk)
                    Text(subtitle)
                        .font(.footnote)
                        .foregroundStyle(Color.clubMutedInk)
                }
                Spacer()
                Button("Edit", action: onEdit)
            }

            if let bio = profile.bio, !bio.isEmpty {
                Text(bio)
                    .font(.subheadline)
                    .foregroundStyle(Color.clubInk)
            }

            HStack(alignment: .top, spacing: 16) {
                statistic(Text(profile.recipeCount ?? 0, format: .number), label: "Recipes")
                statistic(Text(profile.followerCount ?? 0, format: .number.notation(.compactName)), label: "Followers")
                statistic(Text(profile.followingCount ?? 0, format: .number), label: "Following")
            }
        }
        .padding(16)
        .background(Color.clubLavender, in: .rect(cornerRadius: 26))
    }

    /// "@handle · City", or just the handle when no location is set.
    private var subtitle: String {
        guard let location = profile.location, !location.isEmpty else {
            return "@\(profile.creator.handle)"
        }
        return "@\(profile.creator.handle) · \(location)"
    }

    private func statistic(_ value: Text, label: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            value
                .font(.title3.weight(.semibold))
                .foregroundStyle(Color.clubInk)
            Text(label)
                .font(.footnote)
                .foregroundStyle(Color.clubMutedInk)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

#Preview {
    ProfileHeaderCard(profile: SampleData.mikaProfile) {}
        .padding()
}
