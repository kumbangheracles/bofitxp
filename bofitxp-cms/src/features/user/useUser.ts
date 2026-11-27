import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { userService, type UserQueryParams } from "./user.service";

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

  //   const create = useMutation({
  //     mutationFn: (payload: CreateUserPayload) => userService.create(payload),
  //     onSuccess: invalidate,
  //   });

  //   const update = useMutation({
  //     mutationFn: ({ id, payload }: { id: string; payload: UpdateUserPayload }) =>
  //       userService.update(id, payload),
  //     onSuccess: invalidate,
  //   });

  //   const remove = useMutation({
  //     mutationFn: (id: string) => userService.delete(id),
  //     onSuccess: invalidate,
  //   });

  return { listDataUser };
};
