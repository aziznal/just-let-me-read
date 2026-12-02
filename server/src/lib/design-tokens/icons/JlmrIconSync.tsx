import { RefreshCw } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSync: JlmrIcon = ({ size = "body" }) => {
  return <RefreshCw size={iconSizePx[size]} aria-hidden />;
};
