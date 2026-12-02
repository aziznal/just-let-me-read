import { type AxisMode, AxisModes } from "@jlmr/shared/modules/reader/types/axis-mode";
import { getReaderThemes, readerTheme_label } from "@jlmr/shared/modules/reader/types/reader-theme";
import { type ReactNode, useEffect, useRef } from "react";

import { JlmrIconClose } from "#/lib/design-tokens/icons/JlmrIconClose.tsx";
import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";
import type { ReaderSettings } from "#/modules/reader/reader-settings.ts";

const AXIS_OPTIONS: { mode: AxisMode; label: string }[] = [
  { mode: AxisModes.Free, label: "Free" },
  { mode: AxisModes.Auto, label: "Auto" },
  { mode: AxisModes.Horizontal, label: "Horizontal" },
  { mode: AxisModes.Vertical, label: "Vertical" },
];

type ReaderSettingsDialogProps = {
  open: boolean;
  settings: ReaderSettings;
  onChange: (change: Partial<ReaderSettings>) => void;
  onClose: () => void;
};

// The reader settings that apply to every book, in a modal over the pages. A native <dialog> opened
// with showModal() keeps focus inside, closes on Escape, and blocks the page behind it.
// Docs: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog
export function ReaderSettingsDialog({ open, settings, onChange, onClose }: ReaderSettingsDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (element === null) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="m-auto w-full max-w-md rounded-md border border-border-strong bg-background p-4 text-foreground backdrop:bg-foreground/40"
      // Escape and close() both fire close, so the parent's state follows either way.
      onClose={onClose}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-heading3">Settings</h2>
        <JlmrButton variant="text" size="sm" aria-label="Close settings" onClick={onClose}>
          <JlmrIconClose />
        </JlmrButton>
      </div>

      <div className="flex flex-col gap-4">
        <SettingRow label="Pan">
          <Segments
            options={AXIS_OPTIONS.map(({ mode, label }) => ({ value: mode, label }))}
            selected={settings.axisMode}
            onSelect={(axisMode) => onChange({ axisMode })}
          />
        </SettingRow>
        <SettingRow label="Theme">
          <Segments
            options={getReaderThemes().map((theme) => ({ value: theme, label: readerTheme_label(theme) }))}
            selected={settings.theme}
            onSelect={(theme) => onChange({ theme })}
          />
        </SettingRow>
        <SettingRow label="Smooth scrolling" hint="A scroll step glides, and a thrown drag keeps moving.">
          <Switch checked={settings.smoothScroll} onChange={(smoothScroll) => onChange({ smoothScroll })} />
        </SettingRow>
        <SettingRow label="Force scroll step" hint="Every mouse wheel event moves one step. A trackpad steps too.">
          <Switch checked={settings.forceWheelStep} onChange={(forceWheelStep) => onChange({ forceWheelStep })} />
        </SettingRow>
        <SettingRow
          label="Show toolbar on hover"
          hint="The pointer near the top of the screen shows the toolbar. A click in the middle always does."
        >
          <Switch
            checked={settings.toolbarHoverReveal}
            onChange={(toolbarHoverReveal) => onChange({ toolbarHoverReveal })}
          />
        </SettingRow>
      </div>
    </dialog>
  );
}

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-semibold">{label}</p>
        {hint !== undefined && <p className="text-small text-muted">{hint}</p>}
      </div>
      {children}
    </div>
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
    <div className="flex shrink-0 overflow-hidden rounded-sm border border-border-strong" role="group">
      {options.map(({ value, label }) => (
        <JlmrButton
          key={value}
          variant="text"
          size="sm"
          className="rounded-none hover:no-underline"
          selected={value === selected}
          aria-pressed={value === selected}
          onClick={() => onSelect(value)}
        >
          {label}
        </JlmrButton>
      ))}
    </div>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <JlmrButton size="sm" role="switch" aria-checked={checked} selected={checked} onClick={() => onChange(!checked)}>
      {checked ? "On" : "Off"}
    </JlmrButton>
  );
}
