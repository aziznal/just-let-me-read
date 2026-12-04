import { LayoutGrid } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconGrid: JlmrIcon = ({ size = "body", color }) => {
  return <LayoutGrid size={iconSizePx[size]} color={iconColor(color)} />;
};
