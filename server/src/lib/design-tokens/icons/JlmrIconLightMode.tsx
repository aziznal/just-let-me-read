import { Sun } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconLightMode: JlmrIcon = ({ size = "body" }) => {
  return <Sun size={iconSizePx[size]} aria-hidden />;
};
