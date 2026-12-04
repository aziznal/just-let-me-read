import { ZoomIn } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconZoomIn: JlmrIcon = ({ size = "body" }) => {
  return <ZoomIn size={iconSizePx[size]} aria-hidden />;
};
