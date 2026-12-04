import {
  blockedAreas_fromPreset,
  blockedAreas_matchPreset,
  type Schema_BlockedArea,
} from "@jlmr/shared/modules/reader/schemas/blocked-areas";
import { type AxisMode, AxisModes } from "@jlmr/shared/modules/reader/types/axis-mode";
import { blockedAreaLook_label, getBlockedAreaLooks } from "@jlmr/shared/modules/reader/types/blocked-area-look";
import { blockedAreaPreset_label, getBlockedAreaPresets } from "@jlmr/shared/modules/reader/types/blocked-area-preset";
import { getReaderThemes, readerTheme_label } from "@jlmr/shared/modules/reader/types/reader-theme";
import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { JlmrIconClose } from "@/lib/design-tokens/icons/JlmrIconClose";

import type { ReaderSettings } from "./readerSettings";
import { jlmrText } from "@/lib/design-tokens/text";
import { constants_hitArea } from "@/lib/design-tokens/hit-area";

const AXIS_OPTIONS: { value: AxisMode; label: string }[] = [
  { value: AxisModes.Free, label: "Free" },
  { value: AxisModes.Auto, label: "Auto" },
  { value: AxisModes.Horizontal, label: "Horizontal" },
  { value: AxisModes.Vertical, label: "Vertical" },
];

type ReaderSettingsModalProps = {
  visible: boolean;
  settings: ReaderSettings;
  onChange: (change: Partial<ReaderSettings>) => void;
  onClose: () => void;
  /** Hides the modal and opens the blocked areas editor over the pages. */
  onEditBlockedAreas: () => void;
};

// The reader settings that apply to every book, in a modal over the pages. The Android back button
// closes the modal through onRequestClose, and a tap on the dimmed area outside the card closes it too.
// Docs: https://reactnative.dev/docs/modal
export function ReaderSettingsModal({
  visible,
  settings,
  onChange,
  onClose,
  onEditBlockedAreas,
}: ReaderSettingsModalProps) {
  // Areas the reader edited match no preset, and show as Custom.
  const blockedChoice = settings.blockedAreas.enabled ? (blockedAreas_matchPreset(settings.blockedAreas.areas) ?? "custom") : "off";
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close settings">
        {/* A press inside the card stays in the card, so only the dimmed area closes the modal. */}
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>Settings</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close settings" hitSlop={constants_hitArea.ICON}>
              <JlmrIconClose />
            </Pressable>
          </View>

          <SettingRow label="Pan">
            <Segments options={AXIS_OPTIONS} selected={settings.axisMode} onSelect={(axisMode) => onChange({ axisMode })} />
          </SettingRow>
          <SettingRow label="Theme">
            <Segments
              options={getReaderThemes().map((theme) => ({ value: theme, label: readerTheme_label(theme) }))}
              selected={settings.theme}
              onSelect={(theme) => onChange({ theme })}
            />
          </SettingRow>
          <SettingRow label="Blocked areas">
            <Text style={styles.hint}>
              Touches inside a blocked area do nothing, so a hand resting on the screen cannot move the pages.
            </Text>
            <Segments
              options={[
                { value: "off", label: "Off" },
                ...getBlockedAreaPresets().map((preset) => ({ value: preset, label: blockedAreaPreset_label(preset) })),
                ...(blockedChoice === "custom" ? [{ value: "custom" as const, label: "Custom" }] : []),
              ]}
              selected={blockedChoice}
              onSelect={(choice) => {
                // Custom is already the current choice. Only the editor makes custom areas.
                if (choice === "custom") return;
                onChange({
                  blockedAreas:
                    choice === "off"
                      ? { ...settings.blockedAreas, enabled: false }
                      : { ...settings.blockedAreas, enabled: true, areas: blockedAreas_fromPreset(choice) },
                });
              }}
            />
            {settings.blockedAreas.enabled && <BlockedAreasPreview areas={settings.blockedAreas.areas} />}
            <Pressable onPress={onEditBlockedAreas} accessibilityRole="button" style={styles.editButton}>
              <Text>Edit areas</Text>
            </Pressable>
          </SettingRow>
          <SettingRow label="Show blocked areas">
            <Text style={styles.hint}>Marks the blocked areas over the pages while you read.</Text>
            <Segments
              options={getBlockedAreaLooks().map((look) => ({ value: look, label: blockedAreaLook_label(look) }))}
              selected={settings.blockedAreas.look}
              onSelect={(look) => onChange({ blockedAreas: { ...settings.blockedAreas, look } })}
            />
          </SettingRow>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** A small screen drawn to the screen's shape, with the blocked areas tinted. */
function BlockedAreasPreview({ areas }: { areas: Schema_BlockedArea[] }) {
  const { width, height } = useWindowDimensions();
  return (
    <View style={[styles.preview, { aspectRatio: width / height }]}>
      {areas.map((area, index) => (
        <View
          key={index}
          style={[
            styles.previewArea,
            {
              left: `${area.left * 100}%`,
              top: `${area.top * 100}%`,
              width: `${area.width * 100}%`,
              height: `${area.height * 100}%`,
            },
          ]}
        />
      ))}
    </View>
  );
}

function SettingRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function Segments<T extends string>({
  options,
  selected,
  onSelect,
}: {
  options: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.segments}>
      {options.map(({ value, label }) => {
        const isSelected = value === selected;
        return (
          <Pressable
            key={value}
            onPress={() => onSelect(value)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            style={[styles.segment, isSelected && styles.segmentSelected]}
          >
            <Text style={isSelected && styles.segmentTextSelected}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  card: {
    width: "100%",
    maxWidth: 480,
    gap: 16,
    padding: 16,
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    ...jlmrText.heading3,
  },
  row: {
    gap: 8,
  },
  label: {
    fontWeight: "600",
  },
  hint: {
    color: "#737373",
  },
  editButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
  },
  preview: {
    height: 160,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "#f5f5f5",
  },
  previewArea: {
    position: "absolute",
    backgroundColor: "rgba(220, 38, 38, 0.45)",
  },
  segments: {
    flexDirection: "row",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
    overflow: "hidden",
  },
  segment: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  segmentSelected: {
    backgroundColor: "#262626",
  },
  segmentTextSelected: {
    color: "#ffffff",
  },
});
