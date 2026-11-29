//
//  CommentRow.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct CommentRow: View {
    let comment: RecipeComment
    var isReply = false
    let onLike: () -> Void
    var onReply: (() -> Void)? = nil

    var body: some View {
        HStack(alignment: .top, spacing: isReply ? 8 : 10) {
            CreatorAvatar(creator: comment.author, size: isReply ? 26 : 36)

            VStack(alignment: .leading, spacing: isReply ? 4 : 7) {
                HStack {
                    Text(comment.author.name)
                        .font(isReply ? .footnote : .subheadline)
                        .foregroundStyle(Color.clubInk)
                    Spacer()
                    Text(comment.createdAt, format: .relative(presentation: .named))
                        .font(.caption)
                        .foregroundStyle(Color.clubMutedInk)
                }

                commentText
                    .font(.subheadline)
                    .foregroundStyle(Color.clubInk)

                if let photoName = comment.photoName {
                    RecipePhoto(name: photoName, height: 112, width: 226, cornerRadius: 16)
                }

                if !isReply {
                    actions
                }
            }
        }
    }

    private var commentText: Text {
        if let mention = comment.mentionedName {
            Text("\(Text("@\(mention)").foregroundStyle(.tint)) \(comment.text)")
        } else {
            Text(comment.text)
        }
    }

    private var actions: some View {
        HStack(spacing: 16) {
            Button(action: onLike) {
                Label("\(comment.likeCount)", systemImage: comment.isLiked ? "heart.fill" : "heart")
            }
            .accessibilityLabel(comment.isLiked ? "Unlike, \(comment.likeCount) likes" : "Like, \(comment.likeCount) likes")

            if let onReply {
                Button("Reply", action: onReply)
            }
        }
        .font(.subheadline)
        .buttonStyle(.borderless)
    }
}

#Preview {
    VStack(alignment: .leading, spacing: 12) {
        ForEach(SampleData.misoComments) { comment in
            CommentRow(comment: comment, onLike: {}, onReply: {})
        }
    }
    .padding()
}
