import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import faqService from "@/services/faq.service";

export function useFaq() {
  const { isAuthenticated } = useAuth();

  const query = useQuery({
    queryKey: ["faqs"],
    queryFn: () => faqService.getActiveFaqs(7),
    enabled: isAuthenticated,
  });

  return {
    ...query,
    faqs: query.data ?? [],
    isFaqLoading: query.isLoading,
  };
}
