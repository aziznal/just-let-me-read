import { PanelLeftRightDashed } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconFitMargins: JlmrIcon = ({ size = "body" }) => {
  return <PanelLeftRightDashed size={iconSizePx[size]} aria-hidden />;
};
