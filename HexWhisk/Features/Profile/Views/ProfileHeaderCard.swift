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
                    Text("@\(profile.creator.handle) · \(profile.location)")
                        .font(.footnote)
                        .foregroundStyle(Color.clubMutedInk)
                }
                Spacer()
                Button("Edit", action: onEdit)
            }

            Text(profile.bio)
                .font(.subheadline)
                .foregroundStyle(Color.clubInk)

            HStack(alignment: .top, spacing: 16) {
                statistic(Text(profile.recipeCount, format: .number), label: "Recipes")
                statistic(Text(profile.followerCount, format: .number.notation(.compactName)), label: "Followers")
                statistic(Text(profile.followingCount, format: .number), label: "Following")
            }
        }
        .padding(16)
        .background(Color.clubLavender, in: .rect(cornerRadius: 26))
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
