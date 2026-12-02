import { Smartphone } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconPhone: JlmrIcon = ({ size = "body" }) => {
  return <Smartphone size={iconSizePx[size]} aria-hidden />;
};
