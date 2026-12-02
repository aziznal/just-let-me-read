import { BookOpen } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconBookOpen: JlmrIcon = ({ size = "body" }) => {
  return <BookOpen size={iconSizePx[size]} aria-hidden />;
};
