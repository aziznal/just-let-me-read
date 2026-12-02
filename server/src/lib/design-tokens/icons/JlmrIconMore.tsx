import { Ellipsis } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconMore: JlmrIcon = ({ size = "body" }) => {
  return <Ellipsis size={iconSizePx[size]} aria-hidden />;
};
