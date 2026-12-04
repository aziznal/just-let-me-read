// V15, the editor bars (card 07).
import { JlmrIconLibrary } from "#/lib/design-tokens/icons/JlmrIconLibrary.tsx";
import { saveSpotStatus_label } from "#/modules/tracking/hooks/use-save-spot.ts";

import type { ToolbarLabActions, ToolbarLabVariantProps } from "./toolbar-lab.ts";
import {
  LabCommandButton,
  LabDivider,
  LabPageNav,
  LabStepField,
  LabTones,
  LabTool,
  LabToneProvider,
  LabZoomTools,
  useLabTone,
} from "./toolbar-lab-groups.tsx";
import { constants_toolbarLab, LabBackLink, labPercent, useLabActionList } from "./toolbar-lab-parts.tsx";

function useTool(actions: ToolbarLabActions, id: string) {
  const action = useLabActionList(actions).find((each) => each.id === id);
  if (action === undefined) throw new Error(`No lab action ${id}`);
  return action;
}

function LibraryCorner({ layout }: { layout: "row" | "text" }) {
  const tone = useLabTone();
  return (
    <LabBackLink className={`flex h-8 shrink-0 items-center gap-1.5 justify-self-start rounded-md px-2 text-small ${tone.hover}`}>
      {layout === "row" && <JlmrIconLibrary size="small" />}
      <span className={layout === "row" ? "hidden sm:inline" : ""}>Library</span>
    </LabBackLink>
  );
}

/**
 * 15. Editor bars, as in VS Code or Zed: a dense top bar of text buttons in groups, and a thin status
 * bar at the bottom whose items are buttons too.
 */
export function ToolbarEditor({ actions, visible }: ToolbarLabVariantProps) {
  return (
    <LabToneProvider tone={LabTones.Ink}>
      <EditorBars actions={actions} visible={visible} />
    </LabToneProvider>
  );
}

function EditorBars({ actions, visible }: ToolbarLabVariantProps) {
  const tone = useLabTone();
  const dark = useTool(actions, "dark");
  const fullscreen = useTool(actions, "fullscreen");
  const spot = useTool(actions, "save-spot");
  const devices = useTool(actions, "devices");
  const settings = useTool(actions, "settings");
  const status = `flex h-full shrink-0 cursor-pointer items-center gap-1 px-2 whitespace-nowrap ${tone.hover}`;
  return (
    <>
      <div className={`absolute inset-x-0 top-0 z-toolbar shadow-lg ${tone.bar} ${constants_toolbarLab.SLIDE} ${visible ? "" : constants_toolbarLab.HIDDEN_UP}`}>
        <div className="flex h-10 items-center gap-0.5 overflow-x-auto px-1.5">
          <LibraryCorner layout="text" />
          <LabDivider />
          <LabTool label="Chapters" onClick={() => actions.notBuilt("Chapters (card 29)")} layout="text" />
          <LabTool label="Search" onClick={() => actions.notBuilt("Search (card 25)")} layout="text" />
          <LabDivider />
          <LabZoomTools actions={actions} layout="text" />
          <LabDivider />
          <LabTool label={actions.dark ? "Light" : "Dark"} onClick={dark.run} layout="text" pressed={actions.dark} />
          <LabTool label={fullscreen.label} onClick={fullscreen.run} layout="text" />
          <span className="min-w-4 flex-1" />
          <LabCommandButton actions={actions} label="Commands" />
        </div>
      </div>
      <div
        className={`absolute inset-x-0 bottom-0 z-toolbar text-[0.75rem] ${tone.bar} ${constants_toolbarLab.SLIDE} ${visible ? "" : constants_toolbarLab.HIDDEN_DOWN}`}
      >
        <div className="flex h-7 items-stretch overflow-x-auto">
          <span className="flex min-w-0 shrink items-center truncate px-2 font-semibold">{actions.title}</span>
          <span className="flex shrink-0 items-center px-1">
            <LabPageNav actions={actions} />
          </span>
          <span className={`flex shrink-0 items-center px-2 tabular-nums ${tone.caption}`}>{labPercent(actions)}</span>
          <span className="min-w-2 flex-1" />
          <span className="flex shrink-0 items-center gap-1 px-2">
            Step
            <LabStepField actions={actions} />
          </span>
          <button type="button" className={status} onClick={spot.run}>
            Spot: {saveSpotStatus_label(actions.saveSpotStatus)}
          </button>
          <button type="button" className={status} onClick={devices.run}>
            Devices
          </button>
          <button type="button" className={status} onClick={settings.run}>
            Settings
          </button>
        </div>
      </div>
    </>
  );
}
