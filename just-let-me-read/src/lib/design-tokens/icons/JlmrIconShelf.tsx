import { LibraryBig } from "lucide-react-native";

import { iconColor, iconSizePx, type JlmrIcon } from "./type";

export const JlmrIconShelf: JlmrIcon = ({ size = "body", color }) => {
  return <LibraryBig size={iconSizePx[size]} color={iconColor(color)} />;
};
