import { Save } from "lucide-react";

import { iconSizePx, type JlmrIcon } from "./type.ts";

export const JlmrIconSaveSpot: JlmrIcon = ({ size = "body" }) => {
  return <Save size={iconSizePx[size]} aria-hidden />;
};
