import { RefreshCw } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconSync: JlmrIcon = ({ size = "body", color }) => {
  return <RefreshCw size={iconSizePx[size]} color={iconColor(color)} />;
};
