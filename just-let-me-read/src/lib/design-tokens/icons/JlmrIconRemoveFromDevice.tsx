import { CircleMinus } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconRemoveFromDevice: JlmrIcon = ({ size = "body", color }) => {
  return <CircleMinus size={iconSizePx[size]} color={iconColor(color)} />;
};
