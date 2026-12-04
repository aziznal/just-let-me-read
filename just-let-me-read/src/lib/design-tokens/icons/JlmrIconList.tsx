import { List } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconList: JlmrIcon = ({ size = "body", color }) => {
  return <List size={iconSizePx[size]} color={iconColor(color)} />;
};
