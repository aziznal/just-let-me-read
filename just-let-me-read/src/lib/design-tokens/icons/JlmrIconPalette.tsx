import { Palette } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconPalette: JlmrIcon = ({ size = "body", color }) => {
  return <Palette size={iconSizePx[size]} color={iconColor(color)} />;
};
