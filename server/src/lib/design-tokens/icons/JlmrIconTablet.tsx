import { Tablet } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconTablet: JlmrIcon = ({ size = "body" }) => {
  return <Tablet size={iconSizePx[size]} aria-hidden />;
};
