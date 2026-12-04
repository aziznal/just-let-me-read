import { RotateCcw } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconReset: JlmrIcon = ({ size = "body", color }) => {
  return <RotateCcw size={iconSizePx[size]} color={iconColor(color)} />;
};
