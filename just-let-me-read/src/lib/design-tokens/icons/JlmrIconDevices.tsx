import { MonitorSmartphone } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconDevices: JlmrIcon = ({ size = "body", color }) => {
  return <MonitorSmartphone size={iconSizePx[size]} color={iconColor(color)} />;
};
