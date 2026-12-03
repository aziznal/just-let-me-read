import { ChevronUp } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconChevronUp: JlmrIcon = ({ size = "body" }) => {
  return <ChevronUp size={iconSizePx[size]} aria-hidden />;
};
