import { Bookmark } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconBookmark: JlmrIcon = ({ size = "body" }) => {
  return <Bookmark size={iconSizePx[size]} aria-hidden />;
};
