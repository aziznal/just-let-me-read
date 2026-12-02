import { Library } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconLibrary: JlmrIcon = ({ size = "body" }) => {
  return <Library size={iconSizePx[size]} aria-hidden />;
};
