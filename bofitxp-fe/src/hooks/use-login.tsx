import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import {
  loginValidateSchema,
  loginWithDeviceSchema,
  TDevice,
  TLogin,
  TLoginWithDevice,
} from "@/utils/validation/user.validation";
import { AuthService } from "@/services/auth.service";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import Toast from "react-native-toast-message";
import i18n from "@/i18n";
import { getDeviceInfo } from "@/helpers/deviceInfo";
const useLogin = () => {
  const authServices = new AuthService();
  const { login: loginSaveToken } = useAuth();
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
  } = useForm<TLogin>({
    resolver: yupResolver(loginValidateSchema),
  });

  const { mutate: mutateLogin, isPending: isPendingLogin } = useMutation({
    mutationFn: (payload: TLoginWithDevice) => authServices.login(payload),
    onError(error) {
      setError("root", {
        message: error.message,
      });
      console.log("LOGIN ERR:", JSON.stringify(error, null, 2));
      Toast.show({
        type: "error",
        text1: error.message,
        text2: i18n.t("auth.invalidCredentials"),
      });
    },
    onSuccess: async (data) => {
      await loginSaveToken(data.data); // data.data = token string
      console.log("Data: ", data.data);
      Toast.show({
        type: "success",
        text1: i18n.t("auth.loginSuccess"),
        text2: i18n.t("auth.welcomeBack"),
      });

      reset();

      router.push("/private/(tabs)/home");
    },
  });

  const handleLogin = async (data: TLogin) => {
    const deviceInfo = await getDeviceInfo();

    const timezone =
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta";
    mutateLogin({ ...data, deviceInfo: deviceInfo as TDevice, timezone });
  };

  return { handleLogin, handleSubmit, control, isPendingLogin, errors };
};

export default useLogin;
