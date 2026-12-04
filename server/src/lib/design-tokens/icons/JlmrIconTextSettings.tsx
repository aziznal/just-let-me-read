import { Type } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconTextSettings: JlmrIcon = ({ size = "body" }) => {
  return <Type size={iconSizePx[size]} aria-hidden />;
};
