import { Ellipsis } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconEllipsis: JlmrIcon = ({ size = "body", color }) => {
  return <Ellipsis size={iconSizePx[size]} color={iconColor(color)} />;
};
