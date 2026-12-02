import { Hourglass } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconHourglass: JlmrIcon = ({ size = "body" }) => {
  return <Hourglass size={iconSizePx[size]} aria-hidden />;
};
