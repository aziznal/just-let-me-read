import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { libraryShelves_group, libraryShelves_preview } from "@jlmr/shared/modules/library/library-shelves";
import { BookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { coverFont_label, getCoverFonts } from "@jlmr/shared/modules/library/types/cover-font";
import { coverPalette_label, getCoverPalettes } from "@jlmr/shared/modules/library/types/cover-palette";
import { coverStyle_label, getCoverStyles } from "@jlmr/shared/modules/library/types/cover-style";
import { coverTitlePosition_label, getCoverTitlePositions } from "@jlmr/shared/modules/library/types/cover-title-position";
import { type LibraryView, LibraryViews, libraryView_label } from "@jlmr/shared/modules/library/types/library-view";
import { getSpineTitleDirections, spineTitleDirection_label } from "@jlmr/shared/modules/library/types/spine-title-direction";
import { getSpineWidths, spineWidth_label } from "@jlmr/shared/modules/library/types/spine-width";
import { Stack } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { JlmrIconReset } from "@/lib/design-tokens/icons/JlmrIconReset";
import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";
import { service_library_load } from "@/modules/library/services/load-library";
import { service_serverLibrary_load } from "@/modules/library/services/load-server-library";
import { service_serverLibrary_saveLook } from "@/modules/library/services/save-server-library-look";
import type { Schema_LibraryBook } from "@/modules/library/schemas/library-book";
import type { OkValue } from "@jlmr/shared/result";

import { CoversView } from "../library/CoversView";
import { libraryColors } from "../library/library-colors";
import { libraryEntries_merge } from "../library/library-entry";
import { LibraryLookContext } from "../library/library-look-context";
import type { LibraryViewProps } from "../library/library-view-props";
import { LookControl, LookGroup, LookSegments, LookStepper, LookSwitch } from "../library/LookControls";
import { ShelfView } from "../library/ShelfView";
import { jlmrText } from "@/lib/design-tokens/text";
import { constants_hitArea } from "@/lib/design-tokens/hit-area";
import { constants_libraryLook } from "@jlmr/shared/modules/library/constants";

const constants_lookPreview = {
  // In px: the height of the library preview above the controls.
  HEIGHT: 280,
};

type Loaded = { server: OkValue<Awaited<ReturnType<typeof service_serverLibrary_load>>>; local: Schema_LibraryBook[] };

/** The library look: the controls under a live preview of the reader's own books (card 11 LM8). */
export default function LibraryLook() {
  const [loaded, setLoaded] = useState<Loaded | "failed" | null>(null);

  useEffect(() => {
    void Promise.all([service_serverLibrary_load({ orpc: orpcClient }), service_library_load({ db: appDb() })]).then(
      ([[serverError, server], [localError, local]]) => {
        setLoaded(serverError ? "failed" : { server, local: localError ? [] : local });
      },
    );
  }, []);

  if (loaded === null) return <Message text="Loading your library look…" />;
  if (loaded === "failed") return <Message text="The library look cannot be loaded. Check your connection and try again." />;
  return <LookEditor loaded={loaded} />;
}

function LookEditor({ loaded }: { loaded: Loaded }) {
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState(loaded.server.look);
  const [look, setLook] = useState(saved);
  const [preview, setPreview] = useState<LibraryView>(LibraryViews.Shelf);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const changed = JSON.stringify(look) !== JSON.stringify(saved);
  const set =
    <K extends keyof Schema_LibraryLook>(key: K) =>
    (value: Schema_LibraryLook[K]) =>
      setLook((now) => ({ ...now, [key]: value }));

  const entries = useMemo(
    () => libraryEntries_merge({ local: loaded.local, server: loaded.server.books, serverOnly: [] }),
    [loaded],
  );
  const previewProps: LibraryViewProps = useMemo(
    () => ({
      shelves: libraryShelves_preview(
        libraryShelves_group({
          books: entries.map((entry) => entry.book),
          shelves: loaded.server.shelves,
          order: BookOrders.Title,
          look,
        }),
      ),
      entries: new Map(entries.map((entry) => [entry.book.contentHash, entry])),
      statusOf: () => "",
      // The preview takes no touches, so these never run.
      onOpen: () => undefined,
      onActions: () => undefined,
      onEditShelves: () => undefined,
      bottomPadding: 16,
    }),
    [entries, loaded, look],
  );

  async function save() {
    setSaving(true);
    setError(null);
    const [saveError] = await service_serverLibrary_saveLook({ orpc: orpcClient }, look);
    setSaving(false);
    if (saveError) {
      setError("The look was not saved. Check your connection and try again.");
      return;
    }
    setSaved(look);
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: "Library look",
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable accessibilityRole="button" hitSlop={constants_hitArea.TEXT} onPress={() => setLook(constants_libraryLook.DEFAULT)} style={styles.defaults}>
                <JlmrIconReset size="small" />
                <Text style={styles.headerText}>Defaults</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !changed || saving, busy: saving }}
                disabled={!changed || saving}
                onPress={() => void save()}
                style={[styles.save, (!changed || saving) && styles.saveOff]}
              >
                <Text style={styles.saveText}>{saving ? "Saving…" : changed ? "Save" : "Saved"}</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      {error !== null && <Text style={styles.error}>{error}</Text>}
      <View style={styles.previewBar}>
        <Text style={styles.previewLabel}>Preview</Text>
        <LookSegments
          options={[LibraryViews.Shelf, LibraryViews.Covers].map((value) => ({ value, label: libraryView_label(value) }))}
          value={preview}
          onChange={setPreview}
        />
      </View>
      <View style={styles.preview} pointerEvents="none">
        {previewProps.shelves.length === 0 ? (
          <Text style={styles.empty}>Add a book to the library to see a preview.</Text>
        ) : (
          <LibraryLookContext.Provider value={look}>
            {preview === LibraryViews.Shelf ? <ShelfView {...previewProps} /> : <CoversView {...previewProps} />}
          </LibraryLookContext.Provider>
        )}
      </View>
      <ScrollView contentContainerStyle={[styles.controls, { paddingBottom: insets.bottom + 24 }]}>
        <LookGroup title="Covers">
          <LookControl label="Style">
            <LookSegments options={getCoverStyles().map((value) => ({ value, label: coverStyle_label(value) }))} value={look.coverStyle} onChange={set("coverStyle")} />
          </LookControl>
          <LookControl label="Title">
            <LookSegments
              options={getCoverTitlePositions().map((value) => ({ value, label: coverTitlePosition_label(value) }))}
              value={look.titlePosition}
              onChange={set("titlePosition")}
            />
          </LookControl>
          <LookControl label="Typeface">
            <LookSegments options={getCoverFonts().map((value) => ({ value, label: coverFont_label(value) }))} value={look.font} onChange={set("font")} />
          </LookControl>
          <LookControl label="Colors">
            <LookSegments options={getCoverPalettes().map((value) => ({ value, label: coverPalette_label(value) }))} value={look.palette} onChange={set("palette")} />
          </LookControl>
          <LookControl label={`Corners · ${look.cornerRadius} px`}>
            <LookStepper label="Corners" min={0} max={12} step={1} value={look.cornerRadius} onChange={set("cornerRadius")} />
          </LookControl>
        </LookGroup>
        <LookGroup title="Shelf">
          <LookControl label={`Book size · ${Math.round(look.bookScale * 100)}%`}>
            <LookStepper label="Book size" min={0.7} max={1.4} step={0.05} value={look.bookScale} onChange={set("bookScale")} />
          </LookControl>
          <LookControl label="Spine thickness">
            <LookSegments options={getSpineWidths().map((value) => ({ value, label: spineWidth_label(value) }))} value={look.spineWidth} onChange={set("spineWidth")} />
          </LookControl>
          <LookControl label="Spine text">
            <LookSegments
              options={getSpineTitleDirections().map((value) => ({ value, label: spineTitleDirection_label(value) }))}
              value={look.spineTitleDirection}
              onChange={set("spineTitleDirection")}
            />
          </LookControl>
        </LookGroup>
        <LookGroup title="Library">
          <LookSwitch
            title="Reading ribbon"
            detail="A ribbon marks the books you are reading."
            value={look.showRibbon}
            onChange={set("showRibbon")}
          />
          <LookControl label={`“Recently read” holds ${look.recentCount} ${look.recentCount === 1 ? "book" : "books"}`}>
            <LookStepper label="Recently read" min={1} max={20} step={1} value={look.recentCount} onChange={set("recentCount")} />
          </LookControl>
        </LookGroup>
      </ScrollView>
    </View>
  );
}

function Message({ text }: { text: string }) {
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Library look" }} />
      <Text style={styles.empty}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: libraryColors.background,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  defaults: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerText: {
    ...jlmrText.body,
    color: libraryColors.foreground,
  },
  save: {
    minHeight: 36,
    paddingHorizontal: 14,
    justifyContent: "center",
    borderRadius: 6,
    backgroundColor: libraryColors.accent,
  },
  saveOff: {
    opacity: 0.5,
  },
  saveText: {
    ...jlmrText.heading4,
    color: libraryColors.accentFg,
  },
  error: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: libraryColors.surface,
    color: libraryColors.danger,
  },
  previewBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  previewLabel: {
    ...jlmrText.small,
    fontWeight: "600",
    color: libraryColors.muted,
  },
  preview: {
    height: constants_lookPreview.HEIGHT,
    margin: 16,
    marginBottom: 0,
    overflow: "hidden",
    borderWidth: 1,
    borderRadius: 10,
    borderColor: libraryColors.border,
  },
  controls: {
    gap: 16,
    padding: 16,
  },
  empty: {
    padding: 16,
    color: libraryColors.muted,
  },
});
