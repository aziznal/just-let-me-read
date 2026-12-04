import { Trash2 } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconTrash: JlmrIcon = ({ size = "body", color }) => {
  return <Trash2 size={iconSizePx[size]} color={iconColor(color)} />;
};
