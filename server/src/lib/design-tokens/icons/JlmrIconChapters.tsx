import { TableOfContents } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconChapters: JlmrIcon = ({ size = "body" }) => {
  return <TableOfContents size={iconSizePx[size]} aria-hidden />;
};
