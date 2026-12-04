import { Command } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconCommand: JlmrIcon = ({ size = "body" }) => {
  return <Command size={iconSizePx[size]} aria-hidden />;
};
