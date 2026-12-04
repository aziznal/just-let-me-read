import type { ReactNode } from "react";
import { Pressable, StyleSheet, Switch, Text, View } from "react-native";

import { JlmrIconMinus } from "@/lib/design-tokens/icons/JlmrIconMinus";
import { JlmrIconPlus } from "@/lib/design-tokens/icons/JlmrIconPlus";

import { libraryColors } from "./library-colors";
import { jlmrText } from "@/lib/design-tokens/text";

/** A titled box of controls on the look screen. */
export function LookGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text style={styles.groupTitle}>{title}</Text>
      {children}
    </View>
  );
}

/** One control with its label above it. */
export function LookControl({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.control}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

/** Picks one of a few options. The pills wrap onto a second line on a narrow screen. */
export function LookSegments<T extends string>(props: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segments} accessibilityRole="radiogroup">
      {props.options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: option.value === props.value }}
          onPress={() => props.onChange(option.value)}
          style={[styles.pill, option.value === props.value && styles.pillChosen]}
        >
          <Text style={[styles.pillText, option.value === props.value && styles.pillTextChosen]}>{option.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * Steps a number down or up between `min` and `max`. React Native has no slider of its own, and a
 * slider library needs native code, so the phone uses buttons.
 */
export function LookStepper(props: {
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step: number;
  label: string;
}) {
  // Rounding keeps 0.7 + 0.05 steps from drifting to 0.7500000001.
  const to = (value: number) => Math.round(Math.min(Math.max(value, props.min), props.max) * 100) / 100;
  return (
    <View style={styles.stepper} accessibilityRole="adjustable" accessibilityLabel={props.label}>
      <StepButton icon={<JlmrIconMinus />} label={`Less ${props.label}`} disabled={props.value <= props.min} onPress={() => props.onChange(to(props.value - props.step))} />
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${((props.value - props.min) / (props.max - props.min)) * 100}%` }]} />
      </View>
      <StepButton icon={<JlmrIconPlus />} label={`More ${props.label}`} disabled={props.value >= props.max} onPress={() => props.onChange(to(props.value + props.step))} />
    </View>
  );
}

function StepButton(props: { icon: ReactNode; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={props.label}
      disabled={props.disabled}
      onPress={props.onPress}
      style={[styles.step, props.disabled && styles.disabled]}
    >
      {props.icon}
    </Pressable>
  );
}

/** A setting that is on or off, with a line saying what it does. */
export function LookSwitch(props: { title: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={styles.switchRow}>
      <View style={styles.switchText}>
        <Text style={styles.label}>{props.title}</Text>
        <Text style={styles.detail}>{props.detail}</Text>
      </View>
      <Switch
        accessibilityLabel={props.title}
        value={props.value}
        onValueChange={props.onChange}
        trackColor={{ true: libraryColors.accent, false: libraryColors.border }}
        thumbColor={libraryColors.raised}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: 16,
    padding: 16,
    borderWidth: 1,
    borderRadius: 10,
    borderColor: libraryColors.border,
  },
  groupTitle: {
    fontFamily: "serif",
    ...jlmrText.heading3,
    color: libraryColors.foreground,
  },
  control: {
    gap: 8,
  },
  label: {
    ...jlmrText.small,
    fontWeight: "600",
    color: libraryColors.foreground,
  },
  detail: {
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  segments: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: 12,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 18,
    borderColor: libraryColors.border,
  },
  pillChosen: {
    borderColor: libraryColors.accent,
    backgroundColor: libraryColors.accentSoft,
  },
  pillText: {
    ...jlmrText.small,
    color: libraryColors.foreground,
  },
  pillTextChosen: {
    fontWeight: "600",
    color: libraryColors.accent,
  },
  stepper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  step: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 22,
    borderColor: libraryColors.border,
  },
  disabled: {
    opacity: 0.35,
  },
  track: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: libraryColors.border,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: libraryColors.accent,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  switchText: {
    flex: 1,
    gap: 2,
  },
});
