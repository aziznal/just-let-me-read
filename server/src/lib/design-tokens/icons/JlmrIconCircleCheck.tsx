import { CircleCheck } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconCircleCheck: JlmrIcon = ({ size = "body" }) => {
  return <CircleCheck size={iconSizePx[size]} aria-hidden />;
};
