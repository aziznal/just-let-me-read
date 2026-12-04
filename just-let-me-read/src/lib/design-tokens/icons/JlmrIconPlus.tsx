import { Plus } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconPlus: JlmrIcon = ({ size = "body", color }) => {
  return <Plus size={iconSizePx[size]} color={iconColor(color)} />;
};
