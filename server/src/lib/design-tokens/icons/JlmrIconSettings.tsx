import { Settings } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSettings: JlmrIcon = ({ size = "body" }) => {
  return <Settings size={iconSizePx[size]} aria-hidden />;
};
