import { LogOut } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconSignOut: JlmrIcon = ({ size = "body", color }) => {
  return <LogOut size={iconSizePx[size]} color={iconColor(color)} />;
};
