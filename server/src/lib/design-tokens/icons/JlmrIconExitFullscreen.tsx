import { Minimize } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconExitFullscreen: JlmrIcon = ({ size = "body" }) => {
  return <Minimize size={iconSizePx[size]} aria-hidden />;
};
