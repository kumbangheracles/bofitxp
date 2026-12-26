import { useForm } from "react-hook-form";
import { AuthService } from "@/services/auth.service";
import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { UserProps } from "@/types/user.type";
import { useAppAlert } from "@/context/AppAlertContext";
const useActivation = () => {
  const authServices = new AuthService();
  const { showAlert } = useAppAlert();
  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
  } = useForm();

  const { mutate: mutateActivation, isPending: isPendingActivation } =
    useMutation({
      mutationFn: authServices.activationCode,
      onError(error) {
        setError("root", {
          message: error.message,
        });
        showAlert({ message: error.message });
      },
      onSuccess: () => {
        reset();
        showAlert({
          message: "Account Activation Success.",
          onConfirm: () => router.push("/public/login"),
        });
      },
    });

  const handleActivation = (data: UserProps["activationCode"]) =>
    mutateActivation(data);

  return {
    handleActivation,
    handleSubmit,
    control,
    isPendingActivation,
    errors,
  };
};

export default useActivation;
