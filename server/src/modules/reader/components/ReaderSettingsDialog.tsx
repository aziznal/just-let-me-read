import { type AxisMode, AxisModes } from "@jlmr/shared/modules/reader/types/axis-mode";
import { getReaderThemes, readerTheme_label } from "@jlmr/shared/modules/reader/types/reader-theme";
import { Dialog } from "@base-ui/react/dialog";
import { type ReactNode, useState } from "react";

import { JlmrIconClose } from "#/lib/design-tokens/icons/JlmrIconClose.tsx";
import { constants_dialog } from "#/lib/ui/constants.ts";
import { JlmrSegments } from "#/lib/ui/JlmrSegments.tsx";
import { JlmrSwitch } from "#/lib/ui/JlmrSwitch.tsx";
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
  /** This book's scroll step in CSS px. Null keeps the browser's own step. */
  scrollStep: number | null;
  onScrollStepChange: (scrollStep: number | null) => void;
  onClose: () => void;
};

/** The reader settings, in a Base UI dialog over the pages: first this book's own, then those for every book. */
export function ReaderSettingsDialog({ open, settings, onChange, scrollStep, onScrollStepChange, onClose }: ReaderSettingsDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={constants_dialog.BACKDROP} />
        <Dialog.Popup className={constants_dialog.POPUP}>
          <div className="flex items-center justify-between">
            <Dialog.Title className="text-heading3">Settings</Dialog.Title>
            <Dialog.Close
              aria-label="Close settings"
              className="flex size-control-sm cursor-pointer items-center justify-center rounded-sm hover:bg-foreground/8"
            >
              <JlmrIconClose />
            </Dialog.Close>
          </div>

          <div className="flex flex-col gap-4">
            <p className="text-small font-semibold text-muted">This book</p>
            <SettingRow label="Scroll step" hint="How far one mouse wheel notch or arrow key moves. Empty keeps the browser's own step.">
              <ScrollStepField scrollStep={scrollStep} onChange={onScrollStepChange} />
            </SettingRow>
            <p className="text-small font-semibold text-muted">Every book</p>
            <SettingRow label="Pan">
              <JlmrSegments
                label="Pan"
                options={AXIS_OPTIONS.map(({ mode, label }) => ({ value: mode, label }))}
                value={settings.axisMode}
                onChange={(axisMode) => onChange({ axisMode })}
              />
            </SettingRow>
            <SettingRow label="Theme">
              <JlmrSegments
                label="Theme"
                options={getReaderThemes().map((theme) => ({ value: theme, label: readerTheme_label(theme) }))}
                value={settings.theme}
                onChange={(theme) => onChange({ theme })}
              />
            </SettingRow>
            <SettingRow label="Smooth scrolling" hint="A scroll step glides, and a thrown drag keeps moving.">
              <JlmrSwitch
                label="Smooth scrolling"
                checked={settings.smoothScroll}
                onChange={(smoothScroll) => onChange({ smoothScroll })}
              />
            </SettingRow>
            <SettingRow label="Force scroll step" hint="Every mouse wheel event moves one step. A trackpad steps too.">
              <JlmrSwitch
                label="Force scroll step"
                checked={settings.forceWheelStep}
                onChange={(forceWheelStep) => onChange({ forceWheelStep })}
              />
            </SettingRow>
            <SettingRow
              label="Show toolbar on hover"
              hint="The pointer near the top of the screen shows the toolbar. A click in the middle always does."
            >
              <JlmrSwitch
                label="Show toolbar on hover"
                checked={settings.toolbarHoverReveal}
                onChange={(toolbarHoverReveal) => onChange({ toolbarHoverReveal })}
              />
            </SettingRow>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SettingRow({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    // On a narrow screen the control drops below its label, so wide segments never squeeze the text.
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-semibold">{label}</p>
        {hint !== undefined && <p className="text-small text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** The scroll step in px. An empty field means the browser's own step. */
function ScrollStepField({ scrollStep, onChange }: { scrollStep: number | null; onChange: (scrollStep: number | null) => void }) {
  // The dialog mounts its content on open, so the field starts from the saved step each time.
  const [text, setText] = useState(scrollStep === null ? "" : String(scrollStep));

  function change(next: string) {
    setText(next);
    if (next.trim() === "") {
      onChange(null);
      return;
    }
    const step = Number(next);
    // A half-typed or invalid value keeps the last good step.
    if (Number.isInteger(step) && step > 0) onChange(step);
  }

  return (
    <label className="flex shrink-0 items-center gap-2">
      <input
        type="number"
        min={1}
        aria-label="Scroll step in px"
        className="h-control-sm w-20 rounded-sm border border-border-strong bg-background text-center"
        value={text}
        onChange={(event) => change(event.target.value)}
        placeholder="Auto"
      />
      px
    </label>
  );
}
