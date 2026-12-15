import { ReactNode } from "react";
import { View } from "react-native";

interface PropTypes {
  children: ReactNode;
}

const PrivateChildLayout = ({ children }: PropTypes) => {
  return <View style={{ position: "relative" }}>{children}</View>;
};

export default PrivateChildLayout;
