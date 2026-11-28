import * as ImagePicker from "expo-image-picker";
import { UserService } from "@/services/user.service";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import Toast from "react-native-toast-message";
import i18n from "@/i18n";

const useUploadAvatar = () => {
  const { login, setAuthUser } = useAuth();
  const userService = new UserService();

  const { mutateAsync: uploadAvatar, isPending: isUploadingAvatar } =
    useMutation({
      mutationFn: userService.uploadAvatar,
      onError: (error) => {
        console.error("Upload avatar error:", error);
        Toast.show({
          type: "error",
          text1: i18n.t("validation.uploadAvatarFail"),
          text2: i18n.t("validation.tryAgain"),
        });
      },
      onSuccess: async (result) => {
        const responseData = result?.data?.data ?? result?.data ?? {};
        const updatedUser = responseData.updatedUser ?? responseData;
        const nextToken = responseData.token;
        const avatarUrl =
          responseData.avatarUrl ?? updatedUser.avatarUrl ?? null;

        if (nextToken) {
          await login(nextToken);
        }

        setAuthUser((prev) => {
          if (!prev) return { ...updatedUser, avatarUrl } as any;

          return {
            ...prev,
            ...updatedUser,
            avatarUrl,
          } as any;
        });

        Toast.show({
          type: "success",
          text1: i18n.t("validation.uploadAvatarSuccess"),
        });
      },
    });

  const pickAndUpload = async () => {
    let permission = await ImagePicker.getMediaLibraryPermissionsAsync();

    if (permission.granted !== true) {
      permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    }

    if (permission.granted !== true) {
      Toast.show({
        type: "error",
        text1: i18n.t("validation.cameraPermission"),
      });
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });

    if (!result.canceled && result.assets?.[0]) {
      await uploadAvatar(result.assets[0].uri);
    }
  };

  return {
    pickAndUpload,
    isUploadingAvatar,
  };
};

export default useUploadAvatar;
