import { Search } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSearch: JlmrIcon = ({ size = "body" }) => {
  return <Search size={iconSizePx[size]} aria-hidden />;
};
