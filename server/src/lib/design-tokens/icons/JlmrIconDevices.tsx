import { MonitorSmartphone } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconDevices: JlmrIcon = ({ size = "body" }) => {
  return <MonitorSmartphone size={iconSizePx[size]} aria-hidden />;
};
