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
    private(set) var postedCount = 0
    var draft = ""

    private let logger = Logger.app("Comments")

    init(recipe: Recipe) {
        self.recipe = recipe
    }

    var commentCount: Int {
        recipe.commentCount + postedCount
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

    func toggleLike(_ commentID: RecipeComment.ID) {
        guard var comments = state.value else { return }
        for index in comments.indices {
            if comments[index].id == commentID {
                Self.toggleLike(on: &comments[index])
            }
            for replyIndex in comments[index].replies.indices where comments[index].replies[replyIndex].id == commentID {
                Self.toggleLike(on: &comments[index].replies[replyIndex])
            }
        }
        state = .loaded(comments)
    }

    func send(using service: any CommentService) async {
        guard canSend, var comments = state.value else { return }
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        isSending = true
        defer { isSending = false }

        do {
            let posted = try await service.postComment(text, on: recipe.id, replyingTo: replyingTo?.id)
            if let parentID = replyingTo?.id, let index = comments.firstIndex(where: { $0.id == parentID }) {
                comments[index].replies.append(posted)
            } else {
                comments.append(posted)
            }
            state = .loaded(comments)
            postedCount += 1
            draft = ""
            replyingTo = nil
        } catch {
            logger.error("Posting a comment failed: \(error.localizedDescription)")
        }
    }

    private static func toggleLike(on comment: inout RecipeComment) {
        comment.isLiked.toggle()
        comment.likeCount += comment.isLiked ? 1 : -1
    }
}
