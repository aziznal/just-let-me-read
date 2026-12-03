import { LogOut } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSignOut: JlmrIcon = ({ size = "body" }) => {
  return <LogOut size={iconSizePx[size]} aria-hidden />;
};
