import { constants_textLength } from "@jlmr/shared/constants/text-length";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { JlmrIconChevronDown } from "@/lib/design-tokens/icons/JlmrIconChevronDown";
import { JlmrIconChevronUp } from "@/lib/design-tokens/icons/JlmrIconChevronUp";
import { JlmrIconPlus } from "@/lib/design-tokens/icons/JlmrIconPlus";
import { JlmrIconTrash } from "@/lib/design-tokens/icons/JlmrIconTrash";

import { orpcClient } from "@/integrations/orpc/client";
import { service_serverShelves_create } from "@/modules/library/services/create-server-shelf";
import { service_serverShelves_delete } from "@/modules/library/services/delete-server-shelf";
import { service_serverShelves_rename } from "@/modules/library/services/rename-server-shelf";
import { service_serverShelves_reorder } from "@/modules/library/services/reorder-server-shelves";

import { libraryColors } from "./library-colors";
import { Sheet } from "./Sheet";
import { jlmrText } from "@/lib/design-tokens/text";
import { constants_hitArea } from "@/lib/design-tokens/hit-area";

type Shelf = Pick<Schema_Shelf, "id" | "name">;

/**
 * Adds, renames, reorders and deletes the reader's shelves. Every change goes to the server at once,
 * and `onChanged` reloads the library. A delete asks first and says how many books move to "Unsorted".
 */
export function ShelvesSheet(props: {
  visible: boolean;
  onClose: () => void;
  shelves: Shelf[];
  bookCounts: Map<Schema_Shelf["id"], number>;
  onChanged: () => void;
}) {
  return (
    <Sheet visible={props.visible} onClose={props.onClose}>
      {props.visible && <ShelvesEditor {...props} />}
    </Sheet>
  );
}

function ShelvesEditor({ shelves, bookCounts, onChanged, onClose }: Parameters<typeof ShelvesSheet>[0]) {
  // The order shows at once. The server's answer replaces it through `shelves` after the reload.
  const [order, setOrder] = useState<Shelf[] | null>(null);
  const [deleting, setDeleting] = useState<Shelf | null>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const list = order ?? shelves;

  async function run(action: () => Promise<readonly [unknown, unknown]>, failure: string) {
    setError(null);
    const [actionError] = await action();
    if (actionError) setError(failure);
    setOrder(null);
    onChanged();
  }

  function move(index: number, by: -1 | 1) {
    const next = [...list];
    const [shelf] = next.splice(index, 1);
    if (shelf === undefined) return;
    next.splice(index + by, 0, shelf);
    setOrder(next);
    void run(
      () => service_serverShelves_reorder({ orpc: orpcClient }, { ids: next.map((each) => each.id) }),
      "The new order was not saved.",
    );
  }

  if (deleting !== null) {
    const count = bookCounts.get(deleting.id) ?? 0;
    return (
      <View style={styles.body}>
        <Text style={styles.heading}>Delete “{deleting.name}”?</Text>
        <Text style={styles.muted}>
          {count === 0
            ? "The shelf is empty."
            : `${count === 1 ? "1 book moves" : `${count} books move`} to “Unsorted”. No book is deleted.`}
        </Text>
        <View style={styles.buttons}>
          <Pressable accessibilityRole="button" onPress={() => setDeleting(null)} style={styles.button}>
            <Text style={styles.buttonText}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              const shelf = deleting;
              setDeleting(null);
              void run(() => service_serverShelves_delete({ orpc: orpcClient }, { id: shelf.id }), `“${shelf.name}” was not deleted.`);
            }}
            style={[styles.button, styles.danger]}
          >
            <Text style={styles.dangerText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.editor}>
      <View style={styles.titleRow}>
        <Text style={styles.heading}>Shelves</Text>
        <Pressable accessibilityRole="button" hitSlop={constants_hitArea.TEXT} onPress={onClose}>
          <Text style={styles.link}>Done</Text>
        </Pressable>
      </View>
      <ScrollView style={styles.list} keyboardShouldPersistTaps="handled">
        {list.length === 0 && <Text style={styles.muted}>No shelves yet. Add one below.</Text>}
        {list.map((shelf, index) => (
          <View key={shelf.id} style={styles.row}>
            <ShelfNameInput
              shelf={shelf}
              onRename={(name) =>
                void run(() => service_serverShelves_rename({ orpc: orpcClient }, { id: shelf.id, name }), `“${shelf.name}” was not renamed.`)
              }
            />
            <Text style={styles.count}>{bookCounts.get(shelf.id) ?? 0}</Text>
            <IconButton label={`Move ${shelf.name} up`} icon={<JlmrIconChevronUp />} disabled={index === 0} onPress={() => move(index, -1)} />
            <IconButton label={`Move ${shelf.name} down`} icon={<JlmrIconChevronDown />} disabled={index === list.length - 1} onPress={() => move(index, 1)} />
            <IconButton label={`Delete ${shelf.name}`} icon={<JlmrIconTrash color="danger" />} onPress={() => setDeleting(shelf)} />
          </View>
        ))}
      </ScrollView>
      <View style={styles.row}>
        <TextInput
          value={newName}
          onChangeText={setNewName}
          placeholder="New shelf name"
          placeholderTextColor={libraryColors.muted}
          maxLength={constants_textLength.NAME}
          returnKeyType="done"
          onSubmitEditing={() => addShelf()}
          style={[styles.input, styles.grow]}
        />
        <Pressable
          accessibilityRole="button"
          disabled={newName.trim() === ""}
          onPress={() => addShelf()}
          style={[styles.button, styles.primary, styles.withIcon, newName.trim() === "" && styles.disabled]}
        >
          <JlmrIconPlus size="small" color="accentFg" />
          <Text style={styles.primaryText}>Add</Text>
        </Pressable>
      </View>
      {error !== null && <Text style={styles.error}>{error} Check your connection and try again.</Text>}
    </View>
  );

  function addShelf() {
    const name = newName.trim();
    if (name === "") return;
    setNewName("");
    void run(() => service_serverShelves_create({ orpc: orpcClient }, { name }), `“${name}” was not added.`);
  }
}

/** Renames on "done" or when the field loses focus. An empty name puts the old name back. */
function ShelfNameInput({ shelf, onRename }: { shelf: Shelf; onRename: (name: string) => void }) {
  const [name, setName] = useState(shelf.name);
  const commit = () => {
    const clean = name.trim();
    if (clean === "" || clean === shelf.name) {
      setName(shelf.name);
      return;
    }
    onRename(clean);
  };
  return (
    <TextInput
      value={name}
      onChangeText={setName}
      onBlur={commit}
      onSubmitEditing={commit}
      maxLength={constants_textLength.NAME}
      returnKeyType="done"
      accessibilityLabel={`Name of ${shelf.name}`}
      style={[styles.input, styles.grow]}
    />
  );
}

function IconButton(props: { label: string; icon: ReactNode; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.icon, props.disabled && styles.disabled]}
    >
      {props.icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  editor: {
    flexShrink: 1,
    gap: 10,
    paddingHorizontal: 20,
  },
  body: {
    gap: 12,
    paddingHorizontal: 20,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  heading: {
    ...jlmrText.heading3,
    color: libraryColors.foreground,
  },
  list: {
    flexGrow: 0,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
  },
  grow: {
    flex: 1,
    minWidth: 0,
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
  count: {
    minWidth: 24,
    textAlign: "center",
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  icon: {
    width: 36,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.35,
  },
  muted: {
    ...jlmrText.body,
    color: libraryColors.muted,
  },
  link: {
    ...jlmrText.heading4,
    color: libraryColors.accent,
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
  withIcon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  primaryText: {
    ...jlmrText.heading4,
    color: libraryColors.accentFg,
  },
  danger: {
    backgroundColor: libraryColors.danger,
  },
  dangerText: {
    ...jlmrText.heading4,
    color: libraryColors.dangerFg,
  },
});
