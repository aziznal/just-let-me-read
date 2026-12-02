import { FileText } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconPages: JlmrIcon = ({ size = "body" }) => {
  return <FileText size={iconSizePx[size]} aria-hidden />;
};
