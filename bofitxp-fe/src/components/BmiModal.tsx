import { Controller } from "react-hook-form";
import { View, Text } from "react-native";
import AppInput from "./app-input";
import AppModal from "./app-modal";
import useUpdateUser from "@/hooks/use-update-user";
import { useAppTheme } from "@/hooks/use-app-theme";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "@/hooks/use-translation";
import { useGlobalState } from "@/context/GlobalStateContext";
import { useEffect } from "react";

const BmiModal = () => {
  const { isOpenModalBmi, setIsOpenModalBmi } = useGlobalState();
  const { authUser } = useAuth();

  const theme = useAppTheme();
  const { t } = useTranslation();
  const {
    control: controlUpdateUser,
    errors: errorsUpdateUser,
    handleSubmit: handleSubmitUpdateUser,
    handleUpdateUser: handleMutateUpdateUser,
    isPendingUpdateUser,
    reset,
  } = useUpdateUser();
  useEffect(() => {
    if (authUser) {
      reset({
        body_weight: authUser.body_weight ?? undefined,
        body_height: authUser.body_height ?? undefined,
      });
    }
  }, [authUser, reset]);
  return (
    <AppModal
      visible={isOpenModalBmi}
      onConfirm={handleSubmitUpdateUser((data) => {
        handleMutateUpdateUser(data);
      })}
      confirmText={t("common.save")}
      isConfirmLoading={isPendingUpdateUser}
      title={
        authUser?.body_mass_index === null
          ? t("bmi.inputTitle")
          : t("bmi.calculateTitle")
      }
      onClose={() => setIsOpenModalBmi(false)}
    >
      <View>
        <Controller
          control={controlUpdateUser}
          name="body_weight"
          render={({ field: { onChange, value } }) => (
            <AppInput
              label={t("bmi.bodyWeight")}
              disableFullscreenUI={isPendingUpdateUser}
              keyboardType="numeric"
              isPassword={false}
              onChangeText={(text) => {
                const numberValue = Number(text);

                onChange(
                  text === "" || !Number.isFinite(numberValue)
                    ? undefined
                    : numberValue,
                );
              }}
              value={Number.isFinite(value) ? String(value) : ""}
              autoCapitalize="none"
            />
          )}
        />

        {errorsUpdateUser.body_weight && (
          <Text style={{ color: theme.danger, marginBottom: 10 }}>
            {errorsUpdateUser.body_weight.message}
          </Text>
        )}

        <Controller
          control={controlUpdateUser}
          name="body_height"
          render={({ field: { onChange, value } }) => (
            <AppInput
              label={t("bmi.bodyHeight")}
              disableFullscreenUI={isPendingUpdateUser}
              keyboardType="numeric"
              isPassword={false}
              onChangeText={(text) => {
                const numberValue = Number(text);

                onChange(
                  text === "" || !Number.isFinite(numberValue)
                    ? undefined
                    : numberValue,
                );
              }}
              value={Number.isFinite(value) ? String(value) : ""}
              autoCapitalize="none"
            />
          )}
        />

        {errorsUpdateUser.body_height && (
          <Text style={{ color: theme.danger, marginBottom: 10 }}>
            {errorsUpdateUser.body_height.message}
          </Text>
        )}
      </View>
    </AppModal>
  );
};

export default BmiModal;
