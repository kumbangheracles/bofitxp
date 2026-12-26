import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/libs/axios";
import {
  CreateFaqInput,
  FaqQueryParams,
  UpdateFaqPayload,
} from "@/types/faq.type";
import { faqService } from "./faq.service";

export const faqKeys = {
  all: ["faqs"] as const,
  list: (params: FaqQueryParams) => [...faqKeys.all, "list", params] as const,
  detail: (id: string) => [...faqKeys.all, "detail", id] as const,
};

export const useFaq = (params: FaqQueryParams = {}) => {
  const queryClient = useQueryClient();

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: faqKeys.all });

  const listDataFaq = useQuery({
    queryKey: faqKeys.list(params),
    queryFn: () => faqService.getAll(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const createFaq = useMutation({
    mutationFn: (payload: CreateFaqInput) => faqService.createFaq(payload),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil membuat FAQ");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal membuat FAQ")),
  });

  const updateFaq = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateFaqPayload }) =>
      faqService.updateFaq(id, payload),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil memperbarui FAQ");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal memperbarui FAQ")),
  });

  const deleteFaq = useMutation({
    mutationFn: (id: string) => faqService.deleteFaq(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Berhasil menghapus FAQ");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal menghapus FAQ")),
  });

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: boolean }) =>
      faqService.toggleStatus(id, status),
    onSuccess: async () => {
      await invalidate();
      toast.success("Status FAQ berhasil diubah");
    },
    onError: (err: unknown) =>
      toast.error(getErrorMessage(err, "Gagal mengubah status FAQ")),
  });

  return {
    listDataFaq,
    createFaq,
    updateFaq,
    deleteFaq,
    toggleStatus,
  };
};
