//
//  ClubTextField.swift
//  HexWhisk
//
//  Created by Patryk Mikołajewicz on 17/11/2026.
//

import SwiftUI

struct ClubTextField: View {
    let label: String
    let placeholder: String
    @Binding var text: String
    var contentType: UITextContentType? = nil
    var keyboardType: UIKeyboardType = .default
    var isSecure = false
    var isMultiline = false
    var capitalization: TextInputAutocapitalization = .never
    var disablesAutocorrection = true

    @FocusState private var isFocused: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label)
                .font(.footnote)
                .foregroundStyle(Color.clubMutedInk)
                .accessibilityHidden(true)

            field
                .textContentType(contentType)
                .keyboardType(keyboardType)
                .textInputAutocapitalization(capitalization)
                .autocorrectionDisabled(disablesAutocorrection)
                .focused($isFocused)
                .padding(.horizontal, 14)
                .padding(.vertical, isMultiline ? 12 : 0)
                .frame(minHeight: 48)
                .background(Color.clubField, in: .rect(cornerRadius: 12))
                .overlay {
                    RoundedRectangle(cornerRadius: 12)
                        .strokeBorder(.tint, lineWidth: isFocused ? 1.5 : 0)
                }
                .animation(.easeOut(duration: 0.15), value: isFocused)
        }
        .contentShape(.rect)
        .onTapGesture {
            isFocused = true
        }
    }

    @ViewBuilder
    private var field: some View {
        let prompt = Text(placeholder).foregroundStyle(Color.clubMutedInk)
        if isSecure {
            SecureField(label, text: $text, prompt: prompt)
        } else if isMultiline {
            TextField(label, text: $text, prompt: prompt, axis: .vertical)
                .lineLimit(3...8)
        } else {
            TextField(label, text: $text, prompt: prompt)
        }
    }
}

#Preview {
    @Previewable @State var email = ""
    @Previewable @State var password = ""

    VStack(spacing: 14) {
        ClubTextField(label: "Email address", placeholder: "you@email.com", text: $email, contentType: .username, keyboardType: .emailAddress)
        ClubTextField(label: "Password", placeholder: "Your password", text: $password, contentType: .password, isSecure: true)
    }
    .padding(18)
    .background(Color.clubCard)
}
