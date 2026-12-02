import { RotateCcw } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconReset: JlmrIcon = ({ size = "body" }) => {
  return <RotateCcw size={iconSizePx[size]} aria-hidden />;
};
