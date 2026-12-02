import { Layers } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconLayers: JlmrIcon = ({ size = "body" }) => {
  return <Layers size={iconSizePx[size]} aria-hidden />;
};
