import { Moon } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconDarkMode: JlmrIcon = ({ size = "body" }) => {
  return <Moon size={iconSizePx[size]} aria-hidden />;
};
