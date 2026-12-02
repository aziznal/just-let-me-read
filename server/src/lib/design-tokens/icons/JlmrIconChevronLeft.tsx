import { ChevronLeft } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconChevronLeft: JlmrIcon = ({ size = "body" }) => {
  return <ChevronLeft size={iconSizePx[size]} aria-hidden />;
};
