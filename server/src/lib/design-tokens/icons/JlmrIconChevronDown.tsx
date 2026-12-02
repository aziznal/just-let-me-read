import { ChevronDown } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconChevronDown: JlmrIcon = ({ size = "body" }) => {
  return <ChevronDown size={iconSizePx[size]} aria-hidden />;
};
