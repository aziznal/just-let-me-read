import { ZoomOut } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconZoomOut: JlmrIcon = ({ size = "body" }) => {
  return <ZoomOut size={iconSizePx[size]} aria-hidden />;
};
