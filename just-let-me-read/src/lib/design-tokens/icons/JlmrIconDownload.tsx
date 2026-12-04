import { Download } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconDownload: JlmrIcon = ({ size = "body", color }) => {
  return <Download size={iconSizePx[size]} color={iconColor(color)} />;
};
