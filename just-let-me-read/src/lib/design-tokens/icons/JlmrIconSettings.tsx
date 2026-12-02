import { Settings } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconSettings: JlmrIcon = ({ size = "body" }) => {
  return <Settings size={iconSizePx[size]} color={iconColor} />;
};
