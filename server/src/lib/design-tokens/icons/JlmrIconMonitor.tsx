import { Monitor } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconMonitor: JlmrIcon = ({ size = "body" }) => {
  return <Monitor size={iconSizePx[size]} aria-hidden />;
};
