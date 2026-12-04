import { ChevronUp } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconChevronUp: JlmrIcon = ({ size = "body", color }) => {
  return <ChevronUp size={iconSizePx[size]} color={iconColor(color)} />;
};
