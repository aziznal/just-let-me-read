import { LayoutGrid } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconGrid: JlmrIcon = ({ size = "body" }) => {
  return <LayoutGrid size={iconSizePx[size]} aria-hidden />;
};
