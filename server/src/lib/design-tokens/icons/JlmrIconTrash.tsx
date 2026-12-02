import { Trash2 } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconTrash: JlmrIcon = ({ size = "body" }) => {
  return <Trash2 size={iconSizePx[size]} aria-hidden />;
};
