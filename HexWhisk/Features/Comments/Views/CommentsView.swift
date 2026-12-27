//
//  CommentsView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import SwiftUI

struct CommentsView: View {
    /// Called when a logged-out user tries to comment, reply or like. Reading stays open to guests.
    let onLoginRequired: () -> Void
    /// Called with a comment's author when their avatar or name is tapped.
    let onOpenProfile: (Creator) -> Void

    @Environment(\.commentService) private var commentService
    @Environment(SessionStore.self) private var session
    @State private var viewModel: CommentsViewModel
    @FocusState private var isComposerFocused: Bool

    init(recipe: Recipe, onLoginRequired: @escaping () -> Void, onOpenProfile: @escaping (Creator) -> Void) {
        self.onLoginRequired = onLoginRequired
        self.onOpenProfile = onOpenProfile
        _viewModel = State(initialValue: CommentsViewModel(recipe: recipe))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            header
                .padding(.horizontal, 20)
                .padding(.top, 28)
                .padding(.bottom, 12)

            LoadStateView(state: viewModel.state) {
                await viewModel.load(using: commentService)
            } content: { comments in
                commentList(comments)
            }
        }
        .safeAreaInset(edge: .bottom) {
            if session.isLoggedIn {
                composer
            } else {
                joinPrompt
            }
        }
        .background(Color.clubBackground.ignoresSafeArea())
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .task {
            await viewModel.load(using: commentService)
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 3) {
            Text("Kitchen chatter · \(viewModel.commentCount)")
                .font(.title2)
                .foregroundStyle(Color.clubInk)
            Text(viewModel.recipe.title)
                .font(.footnote)
                .foregroundStyle(Color.clubMutedInk)
        }
    }

    @ViewBuilder
    private func commentList(_ comments: [RecipeComment]) -> some View {
        if comments.isEmpty {
            ContentUnavailableView(
                "No chatter yet",
                systemImage: "bubble.left",
                description: Text("Be the first to say something nice.")
            )
        } else {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    ForEach(comments) { comment in
                        CommentRow(comment: comment) {
                            whenLoggedIn { Task { await viewModel.toggleLike(comment, using: commentService) } }
                        } onReply: {
                            whenLoggedIn {
                                viewModel.reply(to: comment)
                                isComposerFocused = true
                            }
                        } onOpenAuthor: {
                            onOpenProfile(comment.author)
                        }
                        .contextMenu {
                            deleteButton(for: comment)
                        }

                        ForEach(comment.replies) { reply in
                            CommentRow(comment: reply, isReply: true) {
                                whenLoggedIn { Task { await viewModel.toggleLike(reply, using: commentService) } }
                            } onOpenAuthor: {
                                onOpenProfile(reply.author)
                            }
                            .contextMenu {
                                deleteButton(for: reply)
                            }
                            .padding(.leading, 12)
                            .overlay(alignment: .leading) {
                                Capsule()
                                    .fill(Color.clubLavender)
                                    .frame(width: 2)
                            }
                            .padding(.leading, 46)
                        }
                    }
                }
                .padding(.horizontal, 20)
                .padding(.bottom, 12)
            }
            .scrollDismissesKeyboard(.interactively)
        }
    }

    /// Only on your own comments; an empty menu doesn't open at all.
    @ViewBuilder
    private func deleteButton(for comment: RecipeComment) -> some View {
        if session.isLoggedIn, comment.author.id == session.profile?.creator.id {
            Button("Delete", systemImage: "trash", role: .destructive) {
                Task { await viewModel.delete(comment, using: commentService) }
            }
        }
    }

    private func whenLoggedIn(_ action: () -> Void) {
        if session.isLoggedIn {
            action()
        } else {
            onLoginRequired()
        }
    }

    private var joinPrompt: some View {
        ClubPrimaryButton(title: "Log in to join the chatter", action: onLoginRequired)
            .padding(.horizontal, 16)
            .padding(.vertical, 10)
            .background(Color.clubBackground)
            .overlay(alignment: .top) {
                Divider()
            }
    }

    private var composer: some View {
        VStack(alignment: .leading, spacing: 8) {
            if let errorMessage = viewModel.errorMessage {
                Label(errorMessage, systemImage: "exclamationmark.triangle")
                    .font(.footnote)
                    .foregroundStyle(.red)
                    .padding(.horizontal, 4)
            }

            if let replyingTo = viewModel.replyingTo {
                HStack {
                    Text("Replying to \(Text(replyingTo.author.name).bold().foregroundStyle(Color.clubInk))")
                        .foregroundStyle(Color.clubMutedInk)
                    Spacer()
                    Button("Cancel") {
                        viewModel.cancelReply()
                    }
                }
                .font(.footnote)
                .padding(.horizontal, 4)
            }

            HStack(spacing: 8) {
                TextField(viewModel.replyingTo == nil ? "Add a comment…" : "Write a reply…", text: $viewModel.draft, axis: .vertical)
                    .lineLimit(1...4)
                    .focused($isComposerFocused)
                    .padding(.horizontal, 16)
                    .padding(.vertical, 11)
                    .background(Color.clubRaised, in: .rect(cornerRadius: 22))
                    .overlay {
                        RoundedRectangle(cornerRadius: 22)
                            .strokeBorder(Color.clubInk.opacity(0.1))
                    }

                Button("Send", systemImage: "arrow.up") {
                    Task { await viewModel.send(using: commentService) }
                }
                .labelStyle(.iconOnly)
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(.white)
                .frame(width: 36, height: 36)
                .background(Color.accentColor.opacity(viewModel.canSend ? 1 : 0.35), in: .circle)
                .disabled(!viewModel.canSend)
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 10)
        .padding(.bottom, 8)
        .background(Color.clubBackground)
        .overlay(alignment: .top) {
            Divider()
        }
    }
}

#Preview {
    Text("Recipe")
        .sheet(isPresented: .constant(true)) {
            CommentsView(recipe: SampleData.misoNoodles) {} onOpenProfile: { _ in }
        }
        .environment(SessionStore.preview(isLoggedIn: false))
}
