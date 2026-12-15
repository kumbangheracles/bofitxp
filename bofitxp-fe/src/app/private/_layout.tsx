import { Stack, Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import AiCoachFloatingWidget from "@/components/ai-coach-floating-widget";
import PrivateChildLayout from "@/components/Layouts/PrivateChildLayout";

export default function PrivateLayout() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Redirect href="/public/login" />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />

      <AiCoachFloatingWidget />
    </>
  );
}
