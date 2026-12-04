import { constants_textLength } from "@jlmr/shared/constants/text-length";
import { constants_coverHue } from "@jlmr/shared/modules/library/constants";
import { type LibraryBook, libraryBook_autoHue, libraryBook_hueSwatch } from "@jlmr/shared/modules/library/library-book";
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { orpcClient } from "@/integrations/orpc/client";
import { service_serverLibrary_editBook } from "@/modules/library/services/edit-server-book";

import { BookCover } from "./BookCover";
import { libraryColors } from "./library-colors";
import { Sheet } from "./Sheet";
import { jlmrText } from "@/lib/design-tokens/text";

/** Edits the reader's own title and cover color for one book, with a live cover beside the fields. */
export function EditBookSheet({
  book,
  onClose,
  onSaved,
}: {
  book: LibraryBook | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Sheet visible={book !== null} onClose={onClose}>
      {book !== null && <EditBookForm key={book.contentHash} book={book} onClose={onClose} onSaved={onSaved} />}
    </Sheet>
  );
}

function EditBookForm({ book, onClose, onSaved }: { book: LibraryBook; onClose: () => void; onSaved: () => void }) {
  const [title, setTitle] = useState(book.title);
  // Null means "Auto": the hue taken from the file's title.
  const [hue, setHue] = useState<number | null>(book.hue === libraryBook_autoHue(book.seed) ? null : book.hue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cleanTitle = title.trim();
  const preview = { ...book, title: cleanTitle || book.fileTitle, hue: hue ?? libraryBook_autoHue(book.seed) };

  async function save() {
    setSaving(true);
    setError(null);
    const [saveError] = await service_serverLibrary_editBook(
      { orpc: orpcClient },
      {
        contentHash: book.contentHash,
        customTitle: cleanTitle === "" || cleanTitle === book.fileTitle ? null : cleanTitle,
        coverHue: hue,
      },
    );
    setSaving(false);
    if (saveError) {
      setError("The change was not saved. Check your connection and try again.");
      return;
    }
    onSaved();
    onClose();
  }

  return (
    <View style={styles.form}>
      <Text style={styles.heading}>Edit book</Text>
      <View style={styles.top}>
        <BookCover book={preview} width={84} />
        <View style={styles.fields}>
          <Text style={styles.label}>Title</Text>
          <TextInput value={title} onChangeText={setTitle} maxLength={constants_textLength.TITLE} style={styles.input} />
          {cleanTitle !== book.fileTitle && (
            <Pressable accessibilityRole="button" onPress={() => setTitle(book.fileTitle)}>
              <Text style={styles.link} numberOfLines={2}>
                Use the file’s title: {book.fileTitle}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
      <Text style={styles.label}>Color</Text>
      <View style={styles.hues} accessibilityRole="radiogroup">
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: hue === null }}
          onPress={() => setHue(null)}
          style={[styles.auto, hue === null && styles.chosen]}
        >
          <Text style={styles.autoText}>Auto</Text>
        </Pressable>
        {constants_coverHue.CHOICES.map((value) => (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={`Hue ${value}`}
            accessibilityState={{ checked: hue === value }}
            onPress={() => setHue(value)}
            style={[styles.swatch, { backgroundColor: libraryBook_hueSwatch(value) }, hue === value && styles.chosen]}
          />
        ))}
      </View>
      {error !== null && <Text style={styles.error}>{error}</Text>}
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.button}>
          <Text style={styles.buttonText}>Cancel</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: saving }}
          disabled={saving}
          onPress={() => void save()}
          style={[styles.button, styles.primary]}
        >
          <Text style={styles.primaryText}>{saving ? "Saving…" : "Save"}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 14,
    paddingHorizontal: 20,
  },
  heading: {
    ...jlmrText.heading3,
    color: libraryColors.foreground,
  },
  top: {
    flexDirection: "row",
    gap: 16,
  },
  fields: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  label: {
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  input: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: libraryColors.border,
    ...jlmrText.body,
    color: libraryColors.foreground,
  },
  link: {
    ...jlmrText.small,
    color: libraryColors.accent,
  },
  hues: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  auto: {
    height: 36,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 18,
    borderColor: libraryColors.border,
  },
  autoText: {
    ...jlmrText.small,
    color: libraryColors.foreground,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  chosen: {
    borderWidth: 3,
    borderColor: libraryColors.foreground,
  },
  error: {
    color: libraryColors.danger,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderRadius: 6,
  },
  buttonText: {
    ...jlmrText.body,
    color: libraryColors.foreground,
  },
  primary: {
    backgroundColor: libraryColors.accent,
  },
  primaryText: {
    ...jlmrText.heading4,
    color: libraryColors.accentFg,
  },
});
