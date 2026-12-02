import { LibraryBig } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconShelf: JlmrIcon = ({ size = "body" }) => {
  return <LibraryBig size={iconSizePx[size]} aria-hidden />;
};
