import { MoveHorizontal } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconFitWidth: JlmrIcon = ({ size = "body" }) => {
  return <MoveHorizontal size={iconSizePx[size]} aria-hidden />;
};
