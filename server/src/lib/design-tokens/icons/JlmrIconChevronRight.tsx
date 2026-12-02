import { ChevronRight } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconChevronRight: JlmrIcon = ({ size = "body" }) => {
  return <ChevronRight size={iconSizePx[size]} aria-hidden />;
};
