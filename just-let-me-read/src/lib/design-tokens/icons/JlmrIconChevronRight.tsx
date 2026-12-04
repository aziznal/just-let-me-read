import { ChevronRight } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconChevronRight: JlmrIcon = ({ size = "body", color }) => {
  return <ChevronRight size={iconSizePx[size]} color={iconColor(color)} />;
};
