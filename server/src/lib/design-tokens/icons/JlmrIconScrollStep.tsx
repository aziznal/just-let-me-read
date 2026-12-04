import { ArrowDownUp } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconScrollStep: JlmrIcon = ({ size = "body" }) => {
  return <ArrowDownUp size={iconSizePx[size]} aria-hidden />;
};
