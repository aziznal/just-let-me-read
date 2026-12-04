import { Save } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconSaveSpot: JlmrIcon = ({ size = "body", color }) => {
  return <Save size={iconSizePx[size]} color={iconColor(color)} />;
};
