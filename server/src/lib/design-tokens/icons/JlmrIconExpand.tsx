import { Maximize2 } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconExpand: JlmrIcon = ({ size = "body" }) => {
  return <Maximize2 size={iconSizePx[size]} aria-hidden />;
};
