import { X } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconClose: JlmrIcon = ({ size = "body" }) => {
  return <X size={iconSizePx[size]} aria-hidden />;
};
