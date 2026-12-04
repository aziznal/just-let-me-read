import { Pencil } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconPencil: JlmrIcon = ({ size = "body", color }) => {
  return <Pencil size={iconSizePx[size]} color={iconColor(color)} />;
};
