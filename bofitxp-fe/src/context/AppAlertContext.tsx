import React, { createContext, useCallback, useContext, useState } from "react";
import { Text } from "react-native";
import AppModal from "@/components/app-modal";
import { fontSize } from "@/constants/theme";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useTranslation } from "@/hooks/use-translation";

type ButtonVariant =
  | "default"
  | "combo"
  | "primary"
  | "secondary"
  | "danger"
  | "warning"
  | "success";

export interface AppAlertOptions {
  title?: string;
  message?: string;
  confirmText?: string;
  onConfirm?: () => void;
  confirmVariant?: ButtonVariant;
  cancelText?: string;
  onCancel?: () => void;
  cancelVariant?: ButtonVariant;
  onDismiss?: () => void;
}

interface AppAlertContextType {
  showAlert: (options: AppAlertOptions) => void;
}

const AppAlertContext = createContext<AppAlertContextType | null>(null);

export const AppAlertProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const [alert, setAlert] = useState<AppAlertOptions | null>(null);
  const [visible, setVisible] = useState(false);

  const showAlert = useCallback((options: AppAlertOptions) => {
    setAlert(options);
    setVisible(true);
  }, []);

  const close = () => setVisible(false);

  const handleDismiss = () => {
    const onDismiss = alert?.onDismiss;
    close();
    onDismiss?.();
  };

  const handleCancel = () => {
    const onCancel = alert?.onCancel;
    close();
    onCancel?.();
  };

  const handleConfirm = () => {
    const onConfirm = alert?.onConfirm;
    close();
    onConfirm?.();
  };

  return (
    <AppAlertContext.Provider value={{ showAlert }}>
      {children}
      <AppModal
        visible={visible}
        onClose={handleDismiss}
        title={alert?.title}
        onCancel={alert?.onCancel ? handleCancel : undefined}
        cancelText={alert?.cancelText ?? t("common.cancel")}
        cancelVariant={alert?.cancelVariant ?? "default"}
        onConfirm={handleConfirm}
        confirmText={
          alert?.confirmText ??
          (alert?.onCancel ? t("common.confirm") : t("common.ok"))
        }
        confirmVariant={alert?.confirmVariant ?? "primary"}
      >
        {alert?.message ? (
          <Text style={{ color: theme.textSecondary, fontSize: fontSize.md }}>
            {alert.message}
          </Text>
        ) : null}
      </AppModal>
    </AppAlertContext.Provider>
  );
};

export const useAppAlert = () => {
  const ctx = useContext(AppAlertContext);
  if (!ctx) throw new Error("useAppAlert must be used within AppAlertProvider");
  return ctx;
};
