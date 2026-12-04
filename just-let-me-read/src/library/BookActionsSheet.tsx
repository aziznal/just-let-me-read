import { constants_textLength } from "@jlmr/shared/constants/text-length";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { JlmrIconBookOpen } from "@/lib/design-tokens/icons/JlmrIconBookOpen";
import { JlmrIconDownload } from "@/lib/design-tokens/icons/JlmrIconDownload";
import { JlmrIconPencil } from "@/lib/design-tokens/icons/JlmrIconPencil";
import { JlmrIconPlus } from "@/lib/design-tokens/icons/JlmrIconPlus";
import { JlmrIconRemoveFromDevice } from "@/lib/design-tokens/icons/JlmrIconRemoveFromDevice";
import { JlmrIconShelf } from "@/lib/design-tokens/icons/JlmrIconShelf";
import { JlmrIconTrash } from "@/lib/design-tokens/icons/JlmrIconTrash";

import { libraryColors } from "./library-colors";
import type { LibraryEntry } from "./library-entry";
import { Sheet, SheetItem } from "./Sheet";
import { jlmrText } from "@/lib/design-tokens/text";

type Step = "actions" | "move" | "new-shelf" | "remove" | "delete";

/**
 * The actions for one book, from a long press or the "⋯" button. "Move to shelf" and both removals
 * open a second step in the same sheet, so a removal always asks before it happens.
 */
export function BookActionsSheet(props: {
  entry: LibraryEntry | null;
  shelves: Pick<Schema_Shelf, "id" | "name">[];
  onClose: () => void;
  onOpen: (entry: LibraryEntry) => void;
  onEdit: (entry: LibraryEntry) => void;
  onMove: (entry: LibraryEntry, shelfId: Schema_Shelf["id"] | null) => void;
  /** Creates a shelf with this name, then moves the book onto it. */
  onMoveToNewShelf: (entry: LibraryEntry, name: Schema_Shelf["name"]) => void;
  onRemove: (entry: LibraryEntry) => void;
  onDelete: (entry: LibraryEntry) => void;
}) {
  return (
    <Sheet visible={props.entry !== null} onClose={props.onClose}>
      {props.entry !== null && <BookActions key={props.entry.book.contentHash} {...props} entry={props.entry} />}
    </Sheet>
  );
}

function BookActions({
  entry,
  shelves,
  onClose,
  onOpen,
  onEdit,
  onMove,
  onMoveToNewShelf,
  onRemove,
  onDelete,
}: Parameters<typeof BookActionsSheet>[0] & { entry: LibraryEntry }) {
  const [step, setStep] = useState<Step>("actions");
  const [shelfName, setShelfName] = useState("");
  const close = (action: () => void) => () => {
    onClose();
    action();
  };
  const title = <Text style={styles.title} numberOfLines={2}>{entry.book.title}</Text>;

  switch (step) {
    case "actions":
      return (
        <View>
          {title}
          <SheetItem
            icon={entry.local !== null ? <JlmrIconBookOpen /> : <JlmrIconDownload />}
            label={entry.local !== null ? "Open" : "Download to this device"}
            disabled={entry.local === null && entry.serverFile === null}
            onPress={close(() => onOpen(entry))}
          />
          {entry.onServer && <SheetItem icon={<JlmrIconPencil />} label="Edit title and color" onPress={close(() => onEdit(entry))} />}
          {entry.onServer && <SheetItem icon={<JlmrIconShelf />} label="Move to shelf" onPress={() => setStep("move")} />}
          {entry.local !== null && <SheetItem icon={<JlmrIconRemoveFromDevice />} label="Remove from this device" onPress={() => setStep("remove")} />}
          {entry.onServer && <SheetItem icon={<JlmrIconTrash color="danger" />} label="Delete from all devices" danger onPress={() => setStep("delete")} />}
        </View>
      );
    case "move":
      return (
        <View style={styles.move}>
          {title}
          <ScrollView>
            <SheetItem
              label="No shelf"
              selected={entry.book.shelfId === null}
              onPress={close(() => onMove(entry, null))}
            />
            {shelves.map((shelf) => (
              <SheetItem
                key={shelf.id}
                label={shelf.name}
                selected={entry.book.shelfId === shelf.id}
                onPress={close(() => onMove(entry, shelf.id))}
              />
            ))}
            <View style={styles.separator} />
            <SheetItem icon={<JlmrIconPlus />} label="New shelf…" onPress={() => setStep("new-shelf")} />
          </ScrollView>
        </View>
      );
    case "new-shelf":
      return (
        <View style={styles.confirm}>
          <Text style={styles.confirmTitle}>New shelf</Text>
          <Text style={styles.body}>“{entry.book.title}” moves onto the new shelf.</Text>
          <TextInput
            autoFocus
            value={shelfName}
            onChangeText={setShelfName}
            placeholder="Shelf name"
            placeholderTextColor={libraryColors.muted}
            maxLength={constants_textLength.NAME}
            returnKeyType="done"
            onSubmitEditing={() => shelfName.trim() !== "" && close(() => onMoveToNewShelf(entry, shelfName.trim()))()}
            style={styles.input}
          />
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" onPress={() => setStep("move")} style={styles.button}>
              <Text style={styles.buttonText}>Back</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={shelfName.trim() === ""}
              onPress={close(() => onMoveToNewShelf(entry, shelfName.trim()))}
              style={[styles.button, styles.primary, shelfName.trim() === "" && styles.disabled]}
            >
              <Text style={styles.primaryText}>Create and move</Text>
            </Pressable>
          </View>
        </View>
      );
    case "remove":
      return (
        <Confirm
          title={entry.onServer ? "Remove from this device?" : "Remove this book?"}
          body={
            entry.onServer
              ? `“${entry.book.title}” stays on your other devices. Tap the book later to download it again.`
              : `“${entry.book.title}” is only on this device. Removing the book deletes the file for good.`
          }
          action="Remove"
          onCancel={() => setStep("actions")}
          onConfirm={close(() => onRemove(entry))}
        />
      );
    case "delete":
      return (
        <Confirm
          title="Delete from all devices?"
          body={`“${entry.book.title}” and its reading progress leave every device. This cannot be undone.`}
          action="Delete"
          onCancel={() => setStep("actions")}
          onConfirm={close(() => onDelete(entry))}
        />
      );
  }
}

function Confirm(props: { title: string; body: string; action: string; onCancel: () => void; onConfirm: () => void }) {
  return (
    <View style={styles.confirm}>
      <Text style={styles.confirmTitle}>{props.title}</Text>
      <Text style={styles.body}>{props.body}</Text>
      <View style={styles.buttons}>
        <Pressable accessibilityRole="button" onPress={props.onCancel} style={styles.button}>
          <Text style={styles.buttonText}>Cancel</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={props.onConfirm} style={[styles.button, styles.danger]}>
          <Text style={styles.dangerText}>{props.action}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  move: {
    flexShrink: 1,
  },
  body: {
    paddingHorizontal: 20,
    ...jlmrText.body,
    color: libraryColors.muted,
  },
  confirm: {
    gap: 12,
  },
  confirmTitle: {
    paddingHorizontal: 20,
    ...jlmrText.heading3,
    color: libraryColors.foreground,
  },
  buttons: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
    paddingHorizontal: 20,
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
  danger: {
    backgroundColor: libraryColors.danger,
  },
  primary: {
    backgroundColor: libraryColors.accent,
  },
  primaryText: {
    ...jlmrText.heading4,
    color: libraryColors.accentFg,
  },
  disabled: {
    opacity: 0.4,
  },
  separator: {
    height: 1,
    marginVertical: 6,
    backgroundColor: libraryColors.border,
  },
  input: {
    minHeight: 44,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: libraryColors.border,
    ...jlmrText.body,
    color: libraryColors.foreground,
  },
  dangerText: {
    ...jlmrText.heading4,
    color: libraryColors.dangerFg,
  },
});
