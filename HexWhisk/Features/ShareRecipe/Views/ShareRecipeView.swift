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
    @Environment(\.dismiss) private var dismiss
    @State private var viewModel = ShareRecipeViewModel()

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    photoField

                    ClubTextField(label: "Recipe name", placeholder: "Midnight miso noodles", text: $viewModel.title, capitalization: .sentences)

                    HStack(alignment: .top, spacing: 12) {
                        ClubTextField(label: "Servings", placeholder: "2", text: $viewModel.servingsText, keyboardType: .numberPad)
                        ClubTextField(label: "Cook time · minutes", placeholder: "20", text: $viewModel.cookTimeText, keyboardType: .numberPad)
                    }

                    tags

                    ClubTextField(
                        label: "Ingredients · include quantities",
                        placeholder: "400g cooked udon; 240g tofu; 2 tbsp miso…",
                        text: $viewModel.ingredientsText,
                        isMultiline: true,
                        capitalization: .sentences
                    )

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

                    ClubPrimaryButton(title: viewModel.isSharing ? "Sharing…" : "Share with the coven") {
                        Task {
                            if await viewModel.share(using: recipeService) {
                                dismiss()
                            }
                        }
                    }
                    .disabled(!viewModel.canShare)

                    Text("Recipe & photo will be public on your profile.")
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
                        dismiss()
                    }
                }
            }
            .task(id: viewModel.photoItem) {
                await viewModel.loadPhoto()
            }
        }
    }

    private var photoField: some View {
        // PhotosPicker's label is built off the main actor, so the title is worked out here first.
        let pickerTitle = viewModel.photoData == nil ? "Add photo" : "Change photo"
        return HStack(spacing: 12) {
            photoThumbnail

            VStack(alignment: .leading, spacing: 2) {
                Text("Your cover photo")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Color.clubInk)
                PhotosPicker(selection: $viewModel.photoItem, matching: .images) {
                    Label(pickerTitle, systemImage: "camera")
                        .font(.subheadline)
                }
            }

            Spacer()

            if viewModel.photoData != nil {
                Button("Remove photo", systemImage: "xmark") {
                    viewModel.removePhoto()
                }
                .labelStyle(.iconOnly)
            }
        }
    }

    @ViewBuilder
    private var photoThumbnail: some View {
        if let data = viewModel.photoData, let image = UIImage(data: data) {
            Image(uiImage: image)
                .resizable()
                .scaledToFill()
                .frame(width: 94, height: 64)
                .clipShape(.rect(cornerRadius: 18))
                .accessibilityHidden(true)
        } else {
            Image(systemName: "photo")
                .font(.title2)
                .foregroundStyle(Color.clubMutedInk)
                .frame(width: 94, height: 64)
                .background(Color.clubLavender, in: .rect(cornerRadius: 18))
                .accessibilityHidden(true)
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
}
