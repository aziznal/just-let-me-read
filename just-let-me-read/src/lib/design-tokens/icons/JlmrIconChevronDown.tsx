import { ChevronDown } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconChevronDown: JlmrIcon = ({ size = "body", color }) => {
  return <ChevronDown size={iconSizePx[size]} color={iconColor(color)} />;
};
