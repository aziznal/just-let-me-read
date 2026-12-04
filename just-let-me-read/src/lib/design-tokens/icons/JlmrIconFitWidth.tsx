import { MoveHorizontal } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconFitWidth: JlmrIcon = ({ size = "body", color }) => {
  return <MoveHorizontal size={iconSizePx[size]} color={iconColor(color)} />;
};
