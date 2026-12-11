//
//  IngredientRowEditor.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 11/12/2026.
//

import SwiftUI

/// One ingredient in the share form: amount, unit (typed or picked from suggestions) and name.
struct IngredientRowEditor: View {
    @Binding var ingredient: IngredientDraft
    let problem: String?
    /// `nil` hides the ✕, so the last row can't be removed.
    let onRemove: (() -> Void)?

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                TextField("Amount", text: $ingredient.amountText)
                    .keyboardType(.decimalPad)
                    .frame(width: 62)

                HStack(spacing: 2) {
                    TextField("Unit", text: $ingredient.unitText)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                    unitSuggestions
                }
                .frame(width: 78)

                TextField("Ingredient", text: $ingredient.name)
                    .textInputAutocapitalization(.sentences)

                if let onRemove {
                    Button("Remove ingredient", systemImage: "xmark", action: onRemove)
                        .labelStyle(.iconOnly)
                        .foregroundStyle(Color.clubMutedInk)
                }
            }
            .font(.subheadline)
            .foregroundStyle(Color.clubInk)
            .padding(.horizontal, 12)
            .padding(.vertical, 11)
            .background(Color.clubField, in: .rect(cornerRadius: 12))

            if let problem {
                Text(problem)
                    .font(.footnote)
                    .foregroundStyle(.red)
            }
        }
    }

    /// Fills the unit field; people can still type their own ("pinch", "clove").
    private var unitSuggestions: some View {
        Menu {
            ForEach(IngredientUnit.knownUnits, id: \.self) { unit in
                Button(unit.title) {
                    ingredient.unitText = unit.rawValue
                }
            }
        } label: {
            Image(systemName: "chevron.down")
                .font(.caption)
        }
        .accessibilityLabel("Unit suggestions")
    }
}

#Preview {
    @Previewable @State var ingredient = IngredientDraft(amountText: "2", unitText: "tbsp", name: "white miso")
    IngredientRowEditor(ingredient: $ingredient, problem: nil, onRemove: {})
        .padding()
}
