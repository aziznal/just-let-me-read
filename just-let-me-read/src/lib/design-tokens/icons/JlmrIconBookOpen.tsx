import { BookOpen } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconBookOpen: JlmrIcon = ({ size = "body", color }) => {
  return <BookOpen size={iconSizePx[size]} color={iconColor(color)} />;
};
