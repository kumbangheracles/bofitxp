import { Outlet } from "react-router";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-muted p-4">
      <div className="absolute right-4 top-4"><ThemeToggle /></div>
      <div className="w-full max-w-sm"><Outlet /></div>
    </div>
  );
}
