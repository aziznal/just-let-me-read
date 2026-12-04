import { Minus } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconMinus: JlmrIcon = ({ size = "body" }) => {
  return <Minus size={iconSizePx[size]} aria-hidden />;
};
