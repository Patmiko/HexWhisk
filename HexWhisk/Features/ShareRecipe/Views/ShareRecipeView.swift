//
//  ShareRecipeView.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 29/11/2026.
//

import PhotosUI
import SwiftUI

struct ShareRecipeView: View {
    @Environment(\.recipeService) private var recipeService
    @Environment(\.configService) private var configService
    @Environment(\.dismiss) private var dismiss
    @Environment(SessionStore.self) private var session
    @State private var viewModel = ShareRecipeViewModel()
    @State private var isConfirmingDiscard = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    mediaField

                    ClubTextField(label: "Recipe name", placeholder: "e.g. Midnight miso noodles", text: $viewModel.title, capitalization: .sentences)

                    HStack(alignment: .top, spacing: 12) {
                        ClubTextField(label: "Servings", placeholder: "e.g. 2", text: $viewModel.servingsText, keyboardType: .numberPad)
                        ClubTextField(label: "Cook time · minutes", placeholder: "e.g. 20", text: $viewModel.cookTimeText, keyboardType: .numberPad)
                    }

                    difficultyPicker

                    tags

                    ingredientsField

                    ClubTextField(
                        label: "Preparation · step by step",
                        placeholder: "1. Fry the tofu…\n2. Whisk the sauce…",
                        text: $viewModel.preparationText,
                        isMultiline: true,
                        capitalization: .sentences
                    )

                    nutrition

                    if let errorMessage = viewModel.errorMessage {
                        Text(errorMessage)
                            .font(.footnote)
                            .foregroundStyle(.red)
                    }

                    ClubPrimaryButton(title: shareButtonTitle) {
                        Task {
                            if await viewModel.share(using: recipeService) {
                                session.noteRecipesChanged()
                                dismiss()
                            }
                        }
                    }
                    .disabled(!viewModel.canShare)

                    if let shareHint = viewModel.shareHint {
                        Text(shareHint)
                            .font(.footnote)
                            .foregroundStyle(Color.clubMutedInk)
                            .frame(maxWidth: .infinity)
                            .multilineTextAlignment(.center)
                    }

                    Text("Recipe, photos & videos will be public on your profile.")
                        .font(.footnote)
                        .foregroundStyle(Color.clubMutedInk)
                        .frame(maxWidth: .infinity)
                }
                .padding(.horizontal, 20)
                .padding(.top, 4)
                .padding(.bottom, 24)
            }
            .scrollDismissesKeyboard(.interactively)
            .background(Color.clubBackground.ignoresSafeArea())
            .navigationTitle("Share a recipe")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) {
                        if viewModel.hasChanges && !viewModel.isFinishingUpload {
                            isConfirmingDiscard = true
                        } else {
                            viewModel.discard()
                            dismiss()
                        }
                    }
                }
            }
            // A swipe down would skip the question, so it's off while there's something to lose.
            .interactiveDismissDisabled(viewModel.hasChanges || viewModel.isSharing)
            .confirmationDialog("Discard this recipe?", isPresented: $isConfirmingDiscard, titleVisibility: .visible) {
                Button("Discard", role: .destructive) {
                    viewModel.discard()
                    dismiss()
                }
            } message: {
                Text("What you typed and picked will be lost.")
            }
            .task {
                await viewModel.loadLimits(using: configService)
            }
            .task(id: viewModel.pickerItems) {
                await viewModel.loadPickedItems()
            }
        }
    }

    private var shareButtonTitle: String {
        if let progressText = viewModel.progressText {
            return progressText
        }
        return viewModel.isFinishingUpload ? "Finish uploading videos" : "Share with the coven"
    }

    private var mediaField: some View {
        // PhotosPicker's label is built off the main actor, so its values are worked out here first.
        let remaining = viewModel.remainingMediaSlots
        return VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 6) {
                Text("Photos & videos")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Color.clubInk)
                Text("\(viewModel.media.count) / \(viewModel.limits.maxRecipeMedia)")
                    .font(.footnote)
                    .foregroundStyle(Color.clubMutedInk)
                Spacer()
                if viewModel.isLoadingMedia {
                    ProgressView()
                }
                // `maxSelectionCount: 0` would mean unlimited, so the picker is disabled instead when full.
                PhotosPicker(
                    selection: $viewModel.pickerItems,
                    maxSelectionCount: max(remaining, 1),
                    selectionBehavior: .ordered,
                    matching: .any(of: [.images, .videos])
                ) {
                    Label("Add", systemImage: "camera")
                        .font(.subheadline)
                }
                .disabled(remaining == 0 || viewModel.isLoadingMedia || viewModel.isFinishingUpload)
            }

            if viewModel.media.isEmpty {
                Text("Add up to \(viewModel.limits.maxRecipeMedia). The first one becomes the cover.")
                    .font(.footnote)
                    .foregroundStyle(Color.clubMutedInk)
            } else {
                ScrollView(.horizontal) {
                    HStack(spacing: 8) {
                        ForEach(viewModel.media) { item in
                            DraftMediaThumbnail(media: item, isCover: item.id == viewModel.media.first?.id) {
                                viewModel.remove(item)
                            }
                            .contextMenu {
                                Button("Use as cover", systemImage: "star") {
                                    viewModel.makeCover(item)
                                }
                            }
                        }
                    }
                }
                .scrollIndicators(.hidden)
                .disabled(viewModel.isFinishingUpload)

                Text("Touch and hold one to make it the cover.")
                    .font(.caption)
                    .foregroundStyle(Color.clubMutedInk)
            }
        }
    }

    private var difficultyPicker: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("Difficulty")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Color.clubInk)
            Picker("Difficulty", selection: $viewModel.difficulty) {
                ForEach(Difficulty.allCases, id: \.self) { difficulty in
                    Text(difficulty.title)
                }
            }
            .pickerStyle(.segmented)
        }
    }

    private var ingredientsField: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Ingredients")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Color.clubInk)

            ForEach($viewModel.ingredients) { $ingredient in
                IngredientRowEditor(
                    ingredient: $ingredient,
                    problem: viewModel.problem(for: ingredient),
                    onRemove: viewModel.ingredients.count > 1 ? { viewModel.removeIngredient(ingredient) } : nil
                )
            }

            Button {
                viewModel.addIngredient()
            } label: {
                Text("+ Add ingredient")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(Color.clubInk)
                    .padding(.horizontal, 12)
                    .padding(.vertical, 8)
                    .background(Color.clubLavender, in: .capsule)
            }
        }
    }

    private var tags: some View {
        FlowLayout {
            ForEach(viewModel.selectedTags, id: \.self) { tag in
                TagChip(title: tag.title, isSelected: true) {
                    viewModel.remove(tag)
                }
            }
            if !viewModel.availableTags.isEmpty {
                Menu {
                    ForEach(viewModel.availableTags, id: \.self) { tag in
                        Button(tag.title) {
                            viewModel.add(tag)
                        }
                    }
                } label: {
                    Text("+ Add tag")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color.clubInk)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 8)
                        .background(Color.clubLavender, in: .capsule)
                }
            }
        }
    }

    private var nutrition: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Nutrition per serving")
                .font(.subheadline.weight(.semibold))
                .foregroundStyle(Color.clubInk)

            HStack(alignment: .top, spacing: 7) {
                ClubTextField(label: "Calories", placeholder: "0", text: $viewModel.caloriesText, keyboardType: .numberPad)
                ClubTextField(label: "Protein · g", placeholder: "0", text: $viewModel.proteinText, keyboardType: .numberPad)
                ClubTextField(label: "Carbs · g", placeholder: "0", text: $viewModel.carbsText, keyboardType: .numberPad)
                ClubTextField(label: "Fat · g", placeholder: "0", text: $viewModel.fatText, keyboardType: .numberPad)
            }

            Text(viewModel.recipeTotalText)
                .font(.caption)
                .foregroundStyle(Color.clubMutedInk)
        }
        .padding(12)
        .background(Color.clubLavender, in: .rect(cornerRadius: 20))
    }
}

#Preview {
    ShareRecipeView()
        .environment(SessionStore.preview())
}
