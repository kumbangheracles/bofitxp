import "@/global.css";
import "@/i18n";
import Toast from "react-native-toast-message";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StyleSheet, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider as StyledProvider } from "styled-components/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useToastConfig } from "@/components/app-toast";
import GlobalToastManager from "@/components/CustomToastManager";
import { CustomToastProvider } from "@/context/CostumToastProvider";
import { AppAlertProvider } from "@/context/AppAlertContext";
import { GlobalSatateProvider } from "@/context/GlobalStateContext";
import { Colors } from "@/constants/theme";
import BmiModal from "@/components/BmiModal";
import { AppRuntime } from "@/components/app-runtime";
import { configureForegroundNotifications } from "@/helpers/pushNotifications";

configureForegroundNotifications();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const queryClient = new QueryClient();
  const toastConfig = useToastConfig();
  const appTheme = Colors[colorScheme === "dark" ? "dark" : "light"];

  return (
    <GestureHandlerRootView style={styles.gestureRoot}>
      <AuthProvider>
        <AppRuntime />
        <QueryClientProvider client={queryClient}>
          <GlobalSatateProvider>
            <ThemeProvider
              value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
            >
              <StyledProvider theme={appTheme}>
                <CustomToastProvider>
                  <AppAlertProvider>
                    <GlobalToastManager />
                    <AnimatedSplashOverlay />
                    <Stack screenOptions={{ headerShown: false }}></Stack>
                    <Toast config={toastConfig} />
                    <BmiModal />
                  </AppAlertProvider>
                </CustomToastProvider>
              </StyledProvider>
            </ThemeProvider>
          </GlobalSatateProvider>
        </QueryClientProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  gestureRoot: { flex: 1 },
});
