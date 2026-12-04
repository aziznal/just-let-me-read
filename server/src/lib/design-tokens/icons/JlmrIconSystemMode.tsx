import { SunMoon } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSystemMode: JlmrIcon = ({ size = "body" }) => {
  return <SunMoon size={iconSizePx[size]} aria-hidden />;
};
