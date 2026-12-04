import { X } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconClose: JlmrIcon = ({ size = "body", color }) => {
  return <X size={iconSizePx[size]} color={iconColor(color)} />;
};
