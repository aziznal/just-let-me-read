import { PanelLeft } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSidebar: JlmrIcon = ({ size = "body" }) => {
  return <PanelLeft size={iconSizePx[size]} aria-hidden />;
};
