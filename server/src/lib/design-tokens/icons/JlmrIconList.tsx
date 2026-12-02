import { List } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconList: JlmrIcon = ({ size = "body" }) => {
  return <List size={iconSizePx[size]} aria-hidden />;
};
