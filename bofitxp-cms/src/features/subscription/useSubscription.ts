import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/libs/axios";
import {
  CreateSubscriptionInput,
  SubscriptionQueryParams,
  UpdateSubscriptionPayload,
} from "@/types/subscription.type";
import { subscriptionService } from "./subscription.service";

export const subscriptionKeys = {
  all: ["subscriptions"] as const,
  list: (params: SubscriptionQueryParams) =>
    [...subscriptionKeys.all, "list", params] as const,
  detail: (id: string) => [...subscriptionKeys.all, "detail", id] as const,
};

export const useSubscription = (params: SubscriptionQueryParams = {}) => {
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: subscriptionKeys.all });

  const listDataSubscription = useQuery({
    queryKey: subscriptionKeys.list(params),
    queryFn: () => subscriptionService.getAll(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const createSubscription = useMutation({
    mutationFn: (payload: CreateSubscriptionInput) =>
      subscriptionService.createSubscription(payload),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil membuat subscription");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal membuat subscription")),
  });

  const updateSubscription = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateSubscriptionPayload;
    }) => subscriptionService.updateSubscription(id, payload),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil memperbarui subscription");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal memperbarui subscription")),
  });

  const deleteSubscription = useMutation({
    mutationFn: (id: string) => subscriptionService.deleteSubscription(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil menghapus subscription");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal menghapus subscription")),
  });

  return {
    listDataSubscription,
    createSubscription,
    updateSubscription,
    deleteSubscription,
  };
};
