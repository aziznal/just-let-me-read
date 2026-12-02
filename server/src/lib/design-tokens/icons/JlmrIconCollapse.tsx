import { Minimize2 } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconCollapse: JlmrIcon = ({ size = "body" }) => {
  return <Minimize2 size={iconSizePx[size]} aria-hidden />;
};
