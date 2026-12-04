import { PanelLeftRightDashed } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconFitMargins: JlmrIcon = ({ size = "body", color }) => {
  return <PanelLeftRightDashed size={iconSizePx[size]} color={iconColor(color)} />;
};
