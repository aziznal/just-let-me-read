import { Check } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconCheck: JlmrIcon = ({ size = "body" }) => {
  return <Check size={iconSizePx[size]} aria-hidden />;
};
