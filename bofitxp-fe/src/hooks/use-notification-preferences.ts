import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import notificationPreferencesService, {
  NotificationPreferencesPatch,
} from "@/services/notification-preferences.service";

export function useNotificationPreferences() {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: () => notificationPreferencesService.get(),
    enabled: isAuthenticated,
  });

  const mutation = useMutation({
    mutationFn: (patch: NotificationPreferencesPatch) =>
      notificationPreferencesService.update(patch),
    onSuccess: (data) => {
      queryClient.setQueryData(["notification-preferences"], data);
    },
  });

  return { ...query, update: mutation.mutateAsync, isUpdating: mutation.isPending };
}
