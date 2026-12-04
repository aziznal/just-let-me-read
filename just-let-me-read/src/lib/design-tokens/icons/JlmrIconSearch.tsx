import { Search } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconSearch: JlmrIcon = ({ size = "body", color }) => {
  return <Search size={iconSizePx[size]} color={iconColor(color)} />;
};
