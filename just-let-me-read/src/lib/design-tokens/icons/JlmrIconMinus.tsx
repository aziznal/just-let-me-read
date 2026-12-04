import { Minus } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconMinus: JlmrIcon = ({ size = "body", color }) => {
  return <Minus size={iconSizePx[size]} color={iconColor(color)} />;
};
