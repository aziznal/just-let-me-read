import { Palette } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconPalette: JlmrIcon = ({ size = "body" }) => {
  return <Palette size={iconSizePx[size]} aria-hidden />;
};
