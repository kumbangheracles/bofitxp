import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useCustomToast } from "@/context/CostumToastProvider";
import { useAppTheme } from "@/hooks/use-app-theme";
import { AnimatedToast } from "./custom-animated-toast";

// Komponen perantara khusus untuk merender Toast global berdasarkan Context
const GlobalToastManager = () => {
  const theme = useAppTheme();
  const { visible, message, subtitle, type } = useCustomToast();

  const isError = type === "error";
  const isInfo = type === "info";

  const accent = isError ? theme.danger : isInfo ? theme.warning : theme.combo;
  const iconName = isError ? "alert-circle" : isInfo ? "information" : "fire";

  return (
    <AnimatedToast
      visible={visible}
      title={message}
      subtitle={subtitle}
      colors={[accent, accent] as const}
      icons={[
        <MaterialCommunityIcons
          key="toast-icon"
          name={iconName}
          size={22}
          color={accent}
        />,
      ]}
    />
  );
};

export default GlobalToastManager;
