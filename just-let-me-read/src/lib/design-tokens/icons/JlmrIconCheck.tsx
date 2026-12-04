import { Check } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconCheck: JlmrIcon = ({ size = "body", color }) => {
  return <Check size={iconSizePx[size]} color={iconColor(color)} />;
};
