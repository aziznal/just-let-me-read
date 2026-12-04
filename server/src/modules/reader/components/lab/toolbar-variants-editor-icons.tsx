// V19, the editor bars with icons (card 07).
import { JlmrIconChapters } from "#/lib/design-tokens/icons/JlmrIconChapters.tsx";
import { JlmrIconLibrary } from "#/lib/design-tokens/icons/JlmrIconLibrary.tsx";
import { JlmrIconSearch } from "#/lib/design-tokens/icons/JlmrIconSearch.tsx";
import { constants_readerZoom } from "#/modules/reader/constants.ts";
import { saveSpotStatus_label } from "#/modules/tracking/hooks/use-save-spot.ts";

import type { ToolbarLabActions, ToolbarLabVariantProps } from "./toolbar-lab.ts";
import {
  LabCommandButton,
  LabDivider,
  LabPageNav,
  LabTones,
  LabTool,
  LabToneProvider,
  useLabTone,
} from "./toolbar-lab-groups.tsx";
import { constants_toolbarLab, LabBackLink, labPercent, useLabActionList } from "./toolbar-lab-parts.tsx";

function useTools(actions: ToolbarLabActions) {
  const list = useLabActionList(actions);
  const find = (id: string) => {
    const action = list.find((each) => each.id === id);
    if (action === undefined) throw new Error(`No lab action ${id}`);
    return action;
  };
  return { dark: find("dark"), fullscreen: find("fullscreen"), spot: find("save-spot"), devices: find("devices"), settings: find("settings") };
}

/**
 * 19. Editor bars with icons: V15's text buttons, each with a small icon in front, so a tool can be
 * found by shape as well as by name.
 */
export function ToolbarEditorIcons({ actions, visible }: ToolbarLabVariantProps) {
  return (
    <LabToneProvider tone={LabTones.Ink}>
      <EditorIconBars actions={actions} visible={visible} />
    </LabToneProvider>
  );
}

function EditorIconBars({ actions, visible }: ToolbarLabVariantProps) {
  const tone = useLabTone();
  const tools = useTools(actions);
  const list = useLabActionList(actions);
  const fits = list.filter((action) => ["fit-width", "fit-margins", "center"].includes(action.id));
  const status = `flex h-full shrink-0 cursor-pointer items-center gap-1 px-2 whitespace-nowrap ${tone.hover}`;
  return (
    <>
      <div className={`absolute inset-x-0 top-0 z-toolbar shadow-lg ${tone.bar} ${constants_toolbarLab.SLIDE} ${visible ? "" : constants_toolbarLab.HIDDEN_UP}`}>
        <div className="flex h-10 items-center gap-0.5 overflow-x-auto px-1.5">
          <LabBackLink className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-small ${tone.hover}`}>
            <JlmrIconLibrary size="small" />
            Library
          </LabBackLink>
          <LabDivider />
          <LabTool icon={<JlmrIconChapters size="small" />} label="Chapters" onClick={() => actions.notBuilt("Chapters (card 29)")} layout="row" />
          <LabTool icon={<JlmrIconSearch size="small" />} label="Search" onClick={() => actions.notBuilt("Search (card 25)")} layout="row" />
          <LabDivider />
          <LabTool label="−" onClick={() => actions.zoomBy(1 / constants_readerZoom.BUTTON_STEP)} layout="text" />
          <span className="w-10 shrink-0 text-center text-small tabular-nums">{Math.round(actions.zoom * 100)}%</span>
          <LabTool label="+" onClick={() => actions.zoomBy(constants_readerZoom.BUTTON_STEP)} layout="text" />
          {fits.map((fit) => (
            <LabTool key={fit.id} icon={fit.icon} label={fit.label.replace("Fit ", "").replace(" page", "")} onClick={fit.run} layout="row" />
          ))}
          <LabDivider />
          <LabTool icon={tools.dark.icon} label="Dark" onClick={tools.dark.run} layout="row" pressed={actions.dark} />
          <LabTool icon={tools.fullscreen.icon} label="Full screen" onClick={tools.fullscreen.run} layout="row" />
          <span className="min-w-4 flex-1" />
          <LabCommandButton actions={actions} label="Commands" />
        </div>
      </div>
      <div className={`absolute inset-x-0 bottom-0 z-toolbar text-[0.75rem] ${tone.bar} ${constants_toolbarLab.SLIDE} ${visible ? "" : constants_toolbarLab.HIDDEN_DOWN}`}>
        <div className="flex h-7 items-stretch overflow-x-auto">
          <span className="flex min-w-0 shrink items-center truncate px-2 font-semibold">{actions.title}</span>
          <span className="flex shrink-0 items-center px-1">
            <LabPageNav actions={actions} />
          </span>
          <span className={`flex shrink-0 items-center px-2 tabular-nums ${tone.caption}`}>{labPercent(actions)}</span>
          <span className="min-w-2 flex-1" />
          <button type="button" className={status} onClick={tools.spot.run}>
            {tools.spot.icon}
            {saveSpotStatus_label(actions.saveSpotStatus)}
          </button>
          <button type="button" className={status} onClick={tools.devices.run}>
            {tools.devices.icon}
            Devices
          </button>
          <button type="button" className={status} onClick={tools.settings.run}>
            {tools.settings.icon}
            Settings
          </button>
        </div>
      </div>
    </>
  );
}
