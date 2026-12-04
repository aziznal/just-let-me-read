import { ChevronLeft } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconChevronLeft: JlmrIcon = ({ size = "body", color }) => {
  return <ChevronLeft size={iconSizePx[size]} color={iconColor(color)} />;
};
