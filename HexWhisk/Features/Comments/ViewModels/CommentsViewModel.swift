//
//  CommentsViewModel.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 26/11/2026.
//

import Foundation
import Observation
import OSLog

@Observable
final class CommentsViewModel {
    let recipe: Recipe
    private(set) var state: LoadState<[RecipeComment]> = .loading
    private(set) var replyingTo: RecipeComment?
    private(set) var isSending = false
    /// Comments posted minus comments deleted while the sheet is open.
    private(set) var countChange = 0
    /// Shown above the composer when sending or deleting fails.
    private(set) var errorMessage: String?
    var draft = ""

    private let logger = Logger.app("Comments")

    init(recipe: Recipe) {
        self.recipe = recipe
    }

    var commentCount: Int {
        recipe.commentCount + countChange
    }

    var canSend: Bool {
        !draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty && !isSending
    }

    func load(using service: any CommentService) async {
        do {
            state = .loaded(try await service.fetchComments(for: recipe.id))
        } catch is CancellationError {
            return
        } catch {
            logger.error("Loading comments failed: \(error.localizedDescription)")
            state = .failed("We couldn’t load the comments. Try again in a moment.")
        }
    }

    func reply(to comment: RecipeComment) {
        replyingTo = comment
    }

    func cancelReply() {
        replyingTo = nil
    }

    /// Flips the like at once, then takes the server's count, or undoes the change if the call fails.
    func toggleLike(_ comment: RecipeComment, using service: any CommentService) async {
        let shouldLike = !comment.isLiked
        updateComment(comment.id) {
            $0.isLiked = shouldLike
            $0.likeCount += shouldLike ? 1 : -1
        }
        do {
            let state = try await service.setLiked(shouldLike, commentID: comment.id)
            updateComment(comment.id) {
                $0.isLiked = state.isLiked
                $0.likeCount = state.likeCount
            }
        } catch {
            logger.error("Liking a comment failed: \(error.localizedDescription)")
            updateComment(comment.id) {
                $0.isLiked = comment.isLiked
                $0.likeCount = comment.likeCount
            }
        }
    }

    /// On failure the draft stays, so the user can try again.
    func send(using service: any CommentService) async {
        guard canSend, state.value != nil else { return }
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        let parentID = replyingTo?.id
        isSending = true
        errorMessage = nil
        defer { isSending = false }

        do {
            let posted = try await service.postComment(text, on: recipe.id, replyingTo: parentID)
            // Read the list again: likes may have changed it while the request was running.
            guard var comments = state.value else { return }
            if let parentID, let index = comments.firstIndex(where: { $0.id == parentID }) {
                // Replies are oldest first.
                comments[index].replies.append(posted)
            } else {
                // Top-level comments are newest first.
                comments.insert(posted, at: 0)
            }
            state = .loaded(comments)
            countChange += 1
            draft = ""
            replyingTo = nil
        } catch {
            logger.error("Posting a comment failed: \(error.localizedDescription)")
            errorMessage = Self.message(for: error, fallback: "Your comment didn’t go through. Try again.")
        }
    }

    /// Deleting a top-level comment deletes its replies too, like the server does.
    func delete(_ comment: RecipeComment, using service: any CommentService) async {
        errorMessage = nil
        do {
            try await service.deleteComment(id: comment.id)
            guard var comments = state.value else { return }
            comments.removeAll { $0.id == comment.id }
            for index in comments.indices {
                comments[index].replies.removeAll { $0.id == comment.id }
            }
            state = .loaded(comments)
            countChange -= 1 + comment.replies.count
        } catch {
            logger.error("Deleting a comment failed: \(error.localizedDescription)")
            errorMessage = Self.message(for: error, fallback: "We couldn’t delete that comment. Try again.")
        }
    }

    /// Applies `change` to the comment or reply with this ID.
    private func updateComment(_ commentID: RecipeComment.ID, _ change: (inout RecipeComment) -> Void) {
        guard var comments = state.value else { return }
        for index in comments.indices {
            if comments[index].id == commentID {
                change(&comments[index])
            }
            for replyIndex in comments[index].replies.indices where comments[index].replies[replyIndex].id == commentID {
                change(&comments[index].replies[replyIndex])
            }
        }
        state = .loaded(comments)
    }

    private static func message(for error: any Error, fallback: String) -> String {
        (error as? APIError)?.message ?? fallback
    }
}
