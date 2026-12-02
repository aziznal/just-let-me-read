import { Pencil } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconPencil: JlmrIcon = ({ size = "body" }) => {
  return <Pencil size={iconSizePx[size]} aria-hidden />;
};
