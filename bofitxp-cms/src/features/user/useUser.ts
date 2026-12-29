import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { userService, type UserQueryParams } from "./user.service";
import { User } from "@/types/user.type";
import type { CreateUserInput, UpdateUserPayload } from "@/types/user.type";
import { toast } from "sonner";
import { getErrorMessage } from "@/libs/axios";

export const userKeys = {
  all: ["users"] as const,
  list: (params: UserQueryParams) => [...userKeys.all, "list", params] as const,
  detail: (id: string) => [...userKeys.all, "detail", id] as const,
};

export const useUser = (params: UserQueryParams = {}) => {
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: userKeys.all });

  const listDataUser = useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => userService.getAll(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const createUser = useMutation({
    mutationFn: (payload: CreateUserInput) => userService.createUser(payload),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil membuat user");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal membuat user")),
  });

  const updateUser = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: UpdateUserPayload;
    }) => userService.updateUser(id, payload),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil memperbarui user");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal memperbarui user")),
  });

  const deleteUser = useMutation({
    mutationFn: (id: string) => userService.deleteUser(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil menghapus user");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal menghapus user")),
  });

  const grantSubscription = useMutation({
    mutationFn: ({
      id,
      days,
    }: {
      id: string;
      days: number;
    }) => userService.grantSubscription(id, days),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil grant pro plan");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal grant pro plan")),
  });

  const revokeSubscription = useMutation({
    mutationFn: (id: string) => userService.revokeSubscription(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil revoke pro plan");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal revoke pro plan")),
  });

  return {
    listDataUser,
    createUser,
    updateUser,
    deleteUser,
    grantSubscription,
    revokeSubscription,
  };
};
