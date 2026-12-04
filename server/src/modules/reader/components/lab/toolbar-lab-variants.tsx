// The toolbar lab variants (card 07). V45 is the app's toolbar now. The variants left are the future
// toolbar styles of card 32: V47, V19 and V15.
import type { ToolbarLabVariant } from "./toolbar-lab.ts";
import { type LabButtonStyle, LabButtonStyles, ToolbarButtonStyle } from "./toolbar-variants-buttons.tsx";
import { ToolbarEditor } from "./toolbar-variants-editor.tsx";
import { ToolbarEditorIcons } from "./toolbar-variants-editor-icons.tsx";

function buttonStyle(code: string, style: LabButtonStyle, name: string, from: string, description: string): ToolbarLabVariant {
  return { id: `buttons-${style}`, code, name, from, description, render: (props) => <ToolbarButtonStyle {...props} buttonStyle={style} /> };
}

// The codes match the variant table on card 07. The button-style variants share one layout and differ
// only in their buttons.
export const toolbarLab_variants: ToolbarLabVariant[] = [
  buttonStyle("V47", LabButtonStyles.KeyTray, "Key tray", "round seven", "Round seven's key tray, a future toolbar style (card 32)."),
  {
    id: "editor-icons",
    code: "V19",
    name: "Editor bars with icons",
    from: "round three",
    description: "Round three's favourite, kept to compare against V20.",
    render: (props) => <ToolbarEditorIcons {...props} />,
  },
  {
    id: "editor",
    code: "V15",
    name: "Editor bars",
    from: "round two",
    description: "Round two's editor bars, a future toolbar style (card 32).",
    render: (props) => <ToolbarEditor {...props} />,
  },
];

export function toolbarLab_find(id: string | undefined): ToolbarLabVariant | null {
  return toolbarLab_variants.find((variant) => variant.id === id) ?? null;
}
