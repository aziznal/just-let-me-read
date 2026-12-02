import { Plus } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconPlus: JlmrIcon = ({ size = "body" }) => {
  return <Plus size={iconSizePx[size]} aria-hidden />;
};
