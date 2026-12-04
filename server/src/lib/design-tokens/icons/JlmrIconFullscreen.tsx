import { Maximize } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconFullscreen: JlmrIcon = ({ size = "body" }) => {
  return <Maximize size={iconSizePx[size]} aria-hidden />;
};
